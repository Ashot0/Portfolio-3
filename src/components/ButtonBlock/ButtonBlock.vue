<template>
	<div ref="bottomBlock" class="bottom-block">
		<Button
			class="bottom-block__button"
			:link="'https://www.linkedin.com/in/illia-g-816a14269/'"
			:icon="require('@/assets/icons/1.png')"
		/>
		<img
			class="bottom-block__dot"
			src="@/assets/icons/dot.png"
			alt="bottom-block__dot"
		/>
		<Button
			class="bottom-block__button"
			:link="'https://github.com/Ashot0'"
			:icon="require('@/assets/icons/2.png')"
		/>
		<img
			class="bottom-block__dot"
			src="@/assets/icons/dot.png"
			alt="bottom-block__dot"
		/>
		<Button
			class="bottom-block__button"
			:link="'https://t.me/Ashot_69'"
			:icon="require('@/assets/icons/3.png')"
		/>
		<img
			class="bottom-block__dot"
			src="@/assets/icons/dot.png"
			alt="bottom-block__dot"
		/>
		<Button
			class="bottom-block__button"
			:link="'mailto:ilia.holovan@gmail.com'"
			:icon="require('@/assets/icons/4.png')"
		/>
	</div>
</template>

<script>
import { ref, onMounted, onBeforeUnmount, computed } from 'vue';
import Button from '@/components/Button/Button.vue';
import { gsap } from 'gsap';
export default {
	components: {
		Button,
	},
	setup() {
		const bottomBlock = ref(null);
		let media;
		const isLoading = computed(() => store.getters.checkLoading);

		const setIsLoading = () => {
			store.dispatch('setIsLoading', true);
		};
		onMounted(() => {
			media = gsap.matchMedia();
			media.add('(prefers-reduced-motion: no-preference)', () => {
				gsap.fromTo(bottomBlock.value, { y: 24, opacity: 0 }, {
					y: 0, opacity: 1, duration: 0.7, ease: 'power2.out',
					scrollTrigger: { trigger: bottomBlock.value.closest('.footer'), start: 'top 85%', once: true },
				});
			}, bottomBlock.value);
		});
		onBeforeUnmount(() => media?.revert());
		return { bottomBlock, isLoading, setIsLoading };
	},
};
</script>

<style lang="scss" scoped src="./bottom-block.scss" />
