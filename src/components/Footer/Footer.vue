<template>
	<div ref="footer" class="footer">
		<SolarSystem class="footer__solar-system" />
		<div class="footer__wrapper">
			<div class="footer__text-container footer__text-container_1">
				<h2 class="footer__text">LOOKING</h2>
			</div>
			<div class="footer__text-container footer__text-container_2">
				<p class="footer__text footer__text_for">
					<span class="footer__sr-only">FOR</span>
					<span aria-hidden="true">F</span><span class="footer__sun-slot" aria-hidden="true"></span><span aria-hidden="true">R</span>
				</p>
			</div>
			<div class="footer__text-container footer__text-container_3">
				<p class="footer__text">A JOB</p>
			</div>
		</div>
		<ButtonBlock />
	</div>
</template>

<script>
import { ref, onMounted, onBeforeUnmount } from 'vue';
import SolarSystem from '@/components/SolarSystem/SolarSystem.vue';
import ButtonBlock from '@/components/ButtonBlock/ButtonBlock';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
export default {
	components: { SolarSystem, ButtonBlock },
	setup() {
		const footer = ref(null);
		let media;
		onMounted(() => {
			media = gsap.matchMedia();
			media.add('(prefers-reduced-motion: no-preference)', () => {
				gsap.fromTo(footer.value.querySelectorAll('.footer__text-container'), { opacity: 0 }, {
					opacity: 1, duration: 0.8, stagger: 0.16, ease: 'power2.out',
					scrollTrigger: { trigger: footer.value, start: 'top 85%', once: true },
				});
			}, footer.value);
		});
		onBeforeUnmount(() => media?.revert());
		return { footer };
	},
};
</script>

<style lang="scss" scoped src="./footer.scss" />
