<template>
	<div ref="technologies" class="technologies">
		<div class="technologies__header-wrapper">
			<p class="technologies__header">From interface to backend</p>
		</div>
		<p v-for="(group, index) in technologyGroups" :key="index" class="technologies__list">
			<span v-for="technology in group" :key="technology.name" class="technologies__element"
				:style="{ color: technology.color }">{{ technology.name }}</span>
		</p>
	</div>
</template>

<script>
import { ref, onMounted, onBeforeUnmount } from 'vue';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { technologyGroups } from './profile';

gsap.registerPlugin(ScrollTrigger);

export default {
	setup() {
		const technologies = ref(null);
		let media;
		onMounted(() => {
			media = gsap.matchMedia();
			media.add('(prefers-reduced-motion: no-preference)', () => {
				const root = technologies.value;
				const sequence = gsap.timeline({
					scrollTrigger: { trigger: root, start: 'top 88%', end: 'top 22%', scrub: 0.5 },
					defaults: { duration: 0.65, ease: 'power2.out' },
				});
				sequence.fromTo(root.querySelector('.technologies__header'), { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1 });
				root.querySelectorAll('.technologies__list').forEach((row) => {
					sequence.fromTo(row.children, { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, stagger: 0.12 });
				});
			}, technologies.value);
		});
		onBeforeUnmount(() => media?.revert());
		return { technologies, technologyGroups };
	},
};
</script>

<style lang="scss" scoped src="./hero-technologies.scss" />
