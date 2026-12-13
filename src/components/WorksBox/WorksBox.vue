<template>
	<section ref="scene" class="works" :style="{ height: sceneHeight }" aria-label="Projects">
		<div class="works__sticky">
			<div class="works__heading">
				<p class="works__eyebrow">In my orbit</p>
				<h2>Projects & applications</h2>
				<div class="works__filters" role="group" aria-label="Project category">
					<button v-for="filter in planets" :key="filter.id" type="button"
						:aria-pressed="activePlanet.id === filter.id" @click="selectFilter(filter.id)">
						{{ filter.label }} <span>{{ filter.count }}</span>
					</button>
				</div>
			</div>
			<div class="works__camera">
				<div v-for="(planet, planetIndex) in planets" :key="planet.id" class="works__world"
					:class="'works__world_' + planet.id" :data-planet="planetIndex">
					<h3 class="works__world-title">{{ planet.label }}</h3>
					<div class="works__universe" aria-hidden="true">
						<div class="works__orbit-line works__orbit-line_1"></div>
						<div class="works__orbit-line works__orbit-line_2"></div>
						<div class="works__planet">
							<Planet :theme="planet.id" :active="activePlanet.id === planet.id" />
						</div>
					</div>
					<div class="works__wrapper">
						<div v-for="(project, cardIndex) in planet.projects" :key="project.name + (project.platform || '')" class="works__orbit">
							<Project class="works__project" :project="project" />
						</div>
					</div>
				</div>
			</div>
			<div class="works__navigation">
				<p class="works__current-planet">{{ activePlanet.label }}</p>
				<span>{{ String(currentIndex + 1).padStart(2, '0') }} / {{ String(activePlanet.projects.length).padStart(2, '0') }}</span>
				<p v-if="activePlanet.projects.length > 1">Scroll to explore the orbit</p>
				<div class="works__progress"><span :style="{ transform: 'scaleX(' + progress + ')' }"></span></div>
			</div>
		</div>
	</section>
</template>

<script>
import { ref, computed, onMounted, onBeforeUnmount, nextTick } from 'vue';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin';
import Project from '@/components/Project/Project.vue';
import Planet from './Planet.vue';
import projects from './projects';
import applications from './applications';
import { deduplicateProjects, createPlanetLibrary, getLibraryFrame, getCardOrbitState, getWorldState, getOrbitLayout, getWorldPhase, getLibrarySnapPosition } from './catalog';

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);
const planets = createPlanetLibrary(deduplicateProjects([...applications, ...projects.slice().reverse()]));
const totalTravel = planets[planets.length - 1]?.end || 0;

export default {
	components: { Project, Planet },
	setup() {
		const scene = ref(null);
		const planetIndex = ref(0);
		const currentIndex = ref(0);
		const progress = ref(0);
		const reducedMotion = ref(false);
		const activePlanet = computed(() => planets[planetIndex.value]);
		const sceneHeight = computed(() => reducedMotion.value ? 'auto' : (100 + totalTravel * 45) + 'vh');
		let context, motionQuery, orbitTrigger;
		let mounted = false;
		const position = { value: 0 };

		const initOrbit = () => {
			context?.revert();
			const worlds = [...scene.value.querySelectorAll('.works__world')];
			scene.value.querySelectorAll('.works__orbit').forEach(orbit => {
				['transform', 'opacity', 'visibility'].forEach(property => orbit.style.removeProperty(property));
			});
			worlds.forEach(world => { world.inert = false; world.querySelectorAll('.works__project').forEach(card => { card.inert = false; delete card.dataset.face; }); });
			if (reducedMotion.value) return;
			context = gsap.context(() => {
				const cards = worlds.map(world => [...world.querySelectorAll('.works__project')]);
				const orbits = worlds.map(world => [...world.querySelectorAll('.works__orbit')]);
				const orbitSetters = orbits.map(group => group.map(orbit => ({ angle: gsap.quickSetter(orbit, 'rotationZ', 'deg'), opacity: -1 })));
				const worldCache = worlds.map(() => ({}));
				cards.flat().forEach(card => gsap.set(card, { xPercent: -50, yPercent: -50, rotationX: -90, rotationY: 360, rotationZ: -90 }));
				let radius, verticalRadius, travel, angleStep;
				const measure = () => {
					const heading = scene.value.querySelector('.works__heading');
					const navigation = scene.value.querySelector('.works__navigation');
					const headingBottom = heading.offsetTop + heading.offsetHeight;
					const available = Math.max(1, navigation.offsetTop - headingBottom - 32);
					const center = (headingBottom + navigation.offsetTop) / 2;
					worlds.forEach(world => world.style.setProperty('--card-max-height', Math.max(260, available - 64) + 'px'));
					const layout = getOrbitLayout(window.innerWidth, window.innerHeight, cards[0]?.[0]?.offsetWidth || 340, cards[0]?.[0]?.offsetHeight, available);
					radius = layout.radius;
					verticalRadius = layout.verticalRadius;
					angleStep = layout.step;
					travel = Math.max(window.innerWidth, radius * 2);
					const stage = scene.value.querySelector('.works__sticky');
					stage.style.setProperty('--world-y', center + 'px');
					stage.style.setProperty('--scene-perspective', layout.perspective + 'px');
					worlds.forEach(world => {
						world.style.setProperty('--world-y', center + 'px');
						world.style.setProperty('--orbit-depth', layout.depth + 'px');
						world.style.setProperty('--planet-size', layout.planetSize + 'px');
						world.style.setProperty('--orbit-width', (radius * 2) + 'px');
						world.style.setProperty('--orbit-height', (verticalRadius * 2) + 'px');
						world.style.setProperty('--orbit-radius', radius + 'px');
						world.style.setProperty('--orbit-tilt', layout.tilt + 'deg');
					});
				};
				const render = () => {
					const frame = getLibraryFrame(planets, position.value);
					planetIndex.value = frame.transition >= 0.5 ? frame.nextIndex : frame.planetIndex;
					currentIndex.value = frame.transition >= 0.5 ? 0 : Math.round(frame.cardPosition);
					progress.value = totalTravel ? position.value / totalTravel : 1;
					worlds.forEach((world, index) => {
						const outgoing = index === frame.planetIndex;
						const { visible, phase } = getWorldPhase(index, frame);
						if (worldCache[index].phase !== phase || worldCache[index].visible !== visible) {
							gsap.set(world, getWorldState(phase, travel, window.innerHeight, visible));
							worldCache[index] = { phase, visible };
						}
						const locked = !visible || frame.transition > 0;
						if (world.inert !== locked) world.inert = locked;
						if (!visible) return;
						cards[index].forEach((card, cardIndex) => {
							const cardPosition = outgoing ? frame.cardPosition : 0;
							const state = getCardOrbitState(cardIndex, cardPosition, angleStep, cards[index].length);
							const setter = orbitSetters[index][cardIndex];
							setter.angle(state.orbit.rotationZ);
							if (setter.opacity !== state.orbit.autoAlpha) {
								orbits[index][cardIndex].style.opacity = String(state.orbit.autoAlpha);
								orbits[index][cardIndex].style.visibility = state.orbit.autoAlpha ? 'inherit' : 'hidden';
								setter.opacity = state.orbit.autoAlpha;
							}
							const face = state.front ? 'front' : 'back';
							if (card.dataset.face !== face) card.dataset.face = face;
							if (card.style.pointerEvents !== state.card.pointerEvents) card.style.pointerEvents = state.card.pointerEvents;
							const cardLocked = state.card.pointerEvents === 'none' || frame.transition > 0;
							if (card.inert !== cardLocked) card.inert = cardLocked;
						});
					});
				};
				measure();
				render();
				const tween = gsap.to(position, {
					value: totalTravel, ease: 'none', onUpdate: render,
					scrollTrigger: {
						trigger: scene.value, start: 'top top', end: 'bottom bottom', scrub: true,
						snap: {
							snapTo: value => totalTravel ? getLibrarySnapPosition(planets, value * totalTravel) / totalTravel : value,
							delay: 0.15, duration: { min: 0.2, max: 0.45 },
							inertia: false, directional: false, ease: 'power2.inOut',
						},
						onRefresh: () => { measure(); render(); },
					},
				});
				orbitTrigger = tween.scrollTrigger;
			}, scene.value);
			ScrollTrigger.refresh();
		};

		const selectFilter = (id) => {
			const index = planets.findIndex(planet => planet.id === id);
			if (index < 0) return;
			if (reducedMotion.value) {
				planetIndex.value = index;
				scene.value.querySelector('[data-planet="' + index + '"]').scrollIntoView({ block: 'start' });
				return;
			}
			if (!orbitTrigger) return;
			gsap.to(window, { duration: 0.7, scrollTo: orbitTrigger.start + (orbitTrigger.end - orbitTrigger.start) * planets[index].start / totalTravel, ease: 'power2.inOut', overwrite: 'auto' });
		};
		const updateMotion = async () => {
			reducedMotion.value = motionQuery.matches;
			await nextTick();
			if (mounted) initOrbit();
		};
		onMounted(() => {
			mounted = true;
			motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
			motionQuery.addEventListener('change', updateMotion);
			updateMotion();
		});
		onBeforeUnmount(() => {
			mounted = false;
			motionQuery?.removeEventListener('change', updateMotion);
			context?.revert();
		});
		return { scene, planets, activePlanet, currentIndex, progress, sceneHeight, selectFilter };
	},
};
</script>

<style lang="scss" scoped src="./works-box.scss" />
