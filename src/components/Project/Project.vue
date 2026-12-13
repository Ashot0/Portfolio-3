<template>
	<article class="project__wrapper">
		<div class="project__inner">
			<div v-if="project.img" class="project__media" :class="{ 'project__media_phone': isPortrait }">
				<img class="project__image" :src="project.img" alt="" @load="measureImage" />
			</div>
			<div v-else class="project__cover" aria-hidden="true">
				<span>{{ project.name.split(/[·\s]+/).filter(Boolean).slice(0, 2).map(word => word[0]).join('') }}</span>
				<div class="project__cover-orbit"></div>
			</div>
			<div class="project__text-box">
				<p v-if="project.platform" class="project__platform">{{ platformLabels[project.platform] || project.platform }}</p>
				<h3 class="project__name">{{ project.name }}</h3>
				<p class="project__description">{{ project.description }}</p>
			</div>
			<ul class="project__tags" aria-label="Technologies">
				<li v-for="tag in project.tags" :key="tag" class="project__tag"
				:class="'project__tag_' + tag.toLowerCase().replace(/[^a-z0-9]/g, '')">{{ tag }}</li>
			</ul>
			<div v-if="project.live || project.code" class="project__btn-box">
				<a v-if="project.live" :href="project.live" target="_blank" rel="noopener noreferrer" class="project__link">Live</a>
				<a v-if="project.code" :href="project.code" target="_blank" rel="noopener noreferrer" class="project__link">GitHub</a>
			</div>
		</div>
	</article>
</template>

<script>
import { ref, computed } from 'vue';
export default {
	props: {
		project: { type: Object, required: true },
	},
	setup(props) {
		const portraitImage = ref(false);
		const isPortrait = computed(() => props.project.phone || props.project.platform === 'mobile' || portraitImage.value);
		const measureImage = ({ target }) => {
			portraitImage.value = target.naturalHeight > target.naturalWidth * 1.2;
		};
		const platformLabels = { web: 'Web & services', mobile: 'Mobile app', desktop: 'Desktop app', games: 'Godot game', ai: 'AI project' };
		return { platformLabels, isPortrait, measureImage };
	},
};
</script>

<style lang="scss" scoped>
.project {
	&__wrapper {
		position: relative;
		transform-style: preserve-3d;
		backface-visibility: visible;
		width: min(calc(100vw - 40px), clamp(320px, 34vw, 460px));
		height: clamp(480px, 64vh, 620px);
		max-height: var(--card-max-height, none);
		padding: 20px;
		border: 1px solid rgba(176, 212, 148, 0.28);
		border-top-color: rgba(217, 241, 184, 0.6);
		border-radius: 20px;
		background: linear-gradient(145deg, rgba(83, 119, 62, 0.97), rgba(29, 47, 33, 0.99) 65%);
		box-shadow: inset 0 1px 1px rgba(241, 255, 214, 0.15), inset 0 -8px 18px rgba(5, 16, 10, 0.3), 0 12px 0 -6px #14251b, 0 28px 45px rgba(0, 0, 0, 0.5);
		font-family: "Merriweather", serif;
		color: #f1f4e9;
	}

	&__wrapper::after {
		pointer-events: none;
		content: '';
		position: absolute;
		inset: -1px;
		border: 1px solid rgba(183, 211, 145, 0.35);
		border-radius: inherit;
		background: radial-gradient(ellipse at 35% 20%, #49603d, transparent 65%), linear-gradient(145deg, #304c34, #182b20);
		box-shadow: inset 0 1px 1px rgba(242, 255, 214, 0.18), inset 0 -6px 18px rgba(0, 0, 0, 0.3);
		transform: rotateY(180deg) translateZ(1px);
		backface-visibility: hidden;
	}

	&__wrapper[data-face="back"] &__inner { visibility: hidden; }
	&__wrapper[data-face="back"]::after { backface-visibility: visible; }

	&__inner { transform-style: preserve-3d; transform: translateZ(18px); backface-visibility: hidden; display: flex; flex-direction: column; gap: 12px; height: 100%; }
	&__media {
		transform: translateZ(8px);
		backface-visibility: hidden;
		display: flex;
		align-items: center;
		justify-content: center;
		height: clamp(150px, 22vh, 200px);
		flex-shrink: 0;
		padding: 8px;
		border: 1px solid rgba(181, 212, 150, 0.14);
		border-radius: 12px;
		background: rgba(12, 25, 18, 0.5);
		box-shadow: inset 0 2px 10px rgba(0, 0, 0, 0.22), 0 6px 14px rgba(0, 0, 0, 0.2);
	}
	&__media_phone { height: clamp(190px, 28vh, 250px); }
	&__image {
		display: block;
		width: 100%;
		height: 100%;
		min-height: 0;
		object-fit: contain;
		object-position: center;
		border-radius: 4px;
	}
	&__media_phone &__image { width: auto; max-width: 100%; box-shadow: 0 3px 9px rgba(0, 0, 0, 0.35); }

	&__cover {
		transform: translateZ(8px);
		backface-visibility: hidden;
		position: relative;
		display: grid;
		place-items: center;
		height: 110px;
		flex-shrink: 0;
		overflow: hidden;
		border-radius: 12px;
		background: radial-gradient(ellipse at 30% 10%, #75965b, #243e2b 60%, #18251d);
		box-shadow: inset 0 1px 12px rgba(0, 0, 0, 0.3);
		> span { z-index: 1; font-size: 2.7rem; color: #e2ecb8; text-shadow: 0 3px 0 #36522e, 0 10px 16px rgba(0, 0, 0, 0.5); }
	}

	&__cover-orbit { position: absolute; width: 170px; height: 58px; border: 1px solid rgba(203, 226, 164, 0.5); border-radius: 50%; transform: rotate(-25deg); box-shadow: 0 0 0 12px rgba(165, 193, 123, 0.05); }
	&__text-box { transform: translateZ(12px); backface-visibility: hidden; display: flex; flex-direction: column; min-height: 0; overflow: hidden; }
	&__platform { flex-shrink: 0; margin-bottom: 6px; color: #c3d697; font-size: 0.8rem; letter-spacing: 0.12em; text-transform: uppercase; }
	&__name { flex-shrink: 0; margin-bottom: 8px; font-size: 1.5rem; font-weight: 400; overflow-wrap: anywhere; text-shadow: 0 2px 3px rgba(0, 0, 0, 0.4); }
	&__description { min-height: 0; display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: auto; font-size: 1.125rem; line-height: 1.55; color: #e0e8db; }
	&__tags { transform: translateZ(16px); backface-visibility: hidden; flex-shrink: 0; display: flex; flex-wrap: wrap; gap: 6px 10px; list-style: none; margin-top: auto; }
	&__tag {
		color: #c1e3a3;
		font-size: 0.875rem;
		&_godot { color: #8bbce8; }
		&_gdscript { color: #d1b4f0; }
		&_typescript { color: #8cbaf1; }
		&_react, &_reactnative { color: #8cdeef; }
		&_vue, &_nuxt, &_nodejs { color: #8bddad; }
		&_rust, &_laravel { color: #f4b58d; }
		&_scss { color: #f0b1d3; }
		&_javascript { color: #e8df8a; }
	}
	&__btn-box { transform-style: preserve-3d; transform: translateZ(24px); backface-visibility: hidden; flex-shrink: 0; display: flex; gap: 14px; padding-top: 4px; }
	&__link {
		backface-visibility: hidden;
		position: relative;
		isolation: isolate;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 44px;
		min-width: 92px;
		padding: 8px 18px;
		border: 1px solid transparent;
		border-radius: 10px;
		background: linear-gradient(155deg, #27362a, #101912) padding-box,
			linear-gradient(135deg, #e2e7a6, #78b767 45%, #354d2c 75%, #c1c788) border-box;
		box-shadow: inset 0 1px 0 rgba(242, 255, 216, 0.18), 0 3px 0 #101a13, 0 7px 14px rgba(0, 0, 0, 0.4);
		color: #f2edce;
		text-decoration: none;
		font-size: 1rem;
		text-shadow: 0 2px 3px #000;
		transition: transform 0.2s, box-shadow 0.2s, color 0.2s;

		&::before {
			content: '';
			position: absolute;
			z-index: -1;
			inset: -4px;
			border-radius: inherit;
			background: linear-gradient(120deg, #79c965, #dfc370, #93d982, #79c965);
			background-size: 250% 100%;
			filter: blur(7px);
			opacity: 0;
			transition: opacity 0.25s;
		}

		&:hover, &:focus-visible {
			color: white;
			transform: translateY(-2px);
			box-shadow: inset 0 1px 0 rgba(255, 255, 221, 0.35), 0 5px 0 #101a13, 0 10px 22px rgba(0, 0, 0, 0.5);
			&::before { opacity: 0.6; animation: button-glow 4s linear infinite; }
		}

		&:active { transform: translateY(1px); box-shadow: inset 0 2px 6px #0b140d; }
		&:focus-visible { outline: 2px solid #e2e7a6; outline-offset: 5px; }
	}
}

@keyframes button-glow {
	to { background-position: 250% 0; }
}

@media (prefers-reduced-motion: reduce) {
	.project__link { transition: none; }
	.project__link:hover, .project__link:focus-visible { transform: none; }
	.project__link::before { animation: none !important; }
}


@media (max-height: 650px) {
	.project {
		&__wrapper { height: clamp(290px, 68vh, 360px); padding: 16px; }
		&__media, &__cover { height: 85px; }
		&__media_phone { height: 120px; }
		&__inner { gap: 8px; }
		&__description { font-size: 1rem; -webkit-line-clamp: 3; }
	}
}
</style>
