<template><div ref="host" class="planet-renderer"></div></template>

<script>
import { ref, onMounted, onBeforeUnmount, watch } from 'vue';
import * as THREE from 'three';

const palettes = {
	web: ['#ffdfa4', '#d49a60', '#995d3c'], mobile: ['#ffe0bc', '#d59179', '#8f5352'],
	desktop: ['#f7d5a0', '#b58355', '#6c4935'], games: ['#f8d9bd', '#a986a1', '#66536e'], ai: ['#f0d5bc', '#b397bd', '#70617e'],
};
// The expensive procedural surface is baked once, not recalculated every frame.
const bakeVertex = `varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}`;
const bakeFragment = `varying vec2 vUv; uniform vec3 lightColor; uniform vec3 midColor; uniform vec3 darkColor;
float hash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float n=0.0,a=0.5;for(int i=0;i<4;i++){n+=a*noise(p);p=p*2.03+vec3(3.1,7.2,1.6);a*=0.5;}return n;}
void main(){float lat=(vUv.y-0.5)*3.14159265,lon=vUv.x*6.2831853;vec3 p=vec3(cos(lat)*cos(lon),sin(lat),cos(lat)*sin(lon))*1.1;float terrain=fbm(p*4.0),detail=noise(p*32.0);vec3 surface=mix(darkColor,midColor,smoothstep(0.25,0.65,terrain));surface=mix(surface,lightColor,smoothstep(0.5,0.8,terrain)*0.7);gl_FragColor=vec4(surface*(0.92+detail*0.16),1.0);}`;

export default {
	props: { theme: { type: String, default: 'web' }, active: Boolean },
	setup(props) {
		const host = ref(null);
		let renderer, scene, camera, sphere, resizeObserver, visibilityObserver, motionQuery, frame;
		let visible = false, lastFrame = 0;
		const resources = [];
		const render = () => { if (renderer) renderer.render(scene, camera); };
		const resize = () => {
			if (!renderer || !host.value) return;
			renderer.setSize(host.value.clientWidth, host.value.clientHeight);
			camera.aspect = host.value.clientWidth / Math.max(1, host.value.clientHeight);
			camera.updateProjectionMatrix();
			render();
		};
		const initialize = () => {
			if (renderer || !host.value) return;
			try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true }); } catch { return; }
			renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
			host.value.appendChild(renderer.domElement);
			scene = new THREE.Scene();
			camera = new THREE.PerspectiveCamera(40, 1, 0.1, 20);
			camera.position.z = 5.5;
			const colors = palettes[props.theme] || palettes.web;
			const texture = new THREE.WebGLRenderTarget(1024, 512, { depthBuffer: false, stencilBuffer: false });
			texture.texture.colorSpace = THREE.LinearSRGBColorSpace;
			const bakeMaterial = new THREE.ShaderMaterial({ vertexShader: bakeVertex, fragmentShader: bakeFragment, uniforms: {
				lightColor: { value: new THREE.Color(colors[0]) }, midColor: { value: new THREE.Color(colors[1]) }, darkColor: { value: new THREE.Color(colors[2]) },
			} });
			const bakeGeometry = new THREE.PlaneGeometry(2, 2);
			const bakeScene = new THREE.Scene();
			bakeScene.add(new THREE.Mesh(bakeGeometry, bakeMaterial));
			renderer.setRenderTarget(texture);
			renderer.render(bakeScene, new THREE.Camera());
			renderer.setRenderTarget(null);
			bakeGeometry.dispose(); bakeMaterial.dispose(); resources.push(texture);
			const material = new THREE.MeshPhongMaterial({ map: texture.texture, shininess: 3 });
			const geometry = new THREE.SphereGeometry(1.1, 64, 48);
			sphere = new THREE.Mesh(geometry, material); scene.add(sphere); resources.push(geometry, material);
			scene.add(new THREE.AmbientLight('#fff2dc', 0.6));
			const sunlight = new THREE.DirectionalLight('#fff0d2', 2.2);
			sunlight.position.set(-3, 4, 5); scene.add(sunlight);
			const rings = new THREE.Group();
			rings.rotation.x = 1.16; rings.rotation.y = props.theme === 'desktop' ? 0.4 : -0.4;
			for (let index = 0; index < 5; index++) {
				const ringGeometry = new THREE.RingGeometry(1.4 + index * 0.07, 1.44 + index * 0.07, 100);
				const ringMaterial = new THREE.MeshBasicMaterial({ color: colors[index % 2], transparent: true, opacity: 0.18 + index * 0.045, side: THREE.DoubleSide });
				rings.add(new THREE.Mesh(ringGeometry, ringMaterial)); resources.push(ringGeometry, ringMaterial);
			}
			scene.add(rings);
			resizeObserver = new ResizeObserver(resize); resizeObserver.observe(host.value); resize();
		};
		const animate = (now) => {
			if (!renderer || !props.active || !visible || document.hidden || motionQuery.matches) return;
			if (now - lastFrame >= 1000 / 30) {
				sphere.rotation.y += Math.min(100, now - lastFrame) * 0.000035;
				lastFrame = now; render();
			}
			frame = requestAnimationFrame(animate);
		};
		const update = () => {
			cancelAnimationFrame(frame);
			if (props.active && visible) initialize();
			if (renderer && props.active && visible && !document.hidden && !motionQuery.matches) {
				lastFrame = performance.now(); frame = requestAnimationFrame(animate);
			}
		};
		onMounted(() => {
			motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
			visibilityObserver = new IntersectionObserver(entries => { visible = entries[0].isIntersecting; update(); });
			visibilityObserver.observe(host.value);
			motionQuery.addEventListener('change', update);
			document.addEventListener('visibilitychange', update);
		});
		watch(() => props.active, update);
		onBeforeUnmount(() => {
			cancelAnimationFrame(frame); resizeObserver?.disconnect(); visibilityObserver?.disconnect();
			motionQuery?.removeEventListener('change', update); document.removeEventListener('visibilitychange', update);
			resources.forEach(resource => resource.dispose()); renderer?.dispose(); renderer = null;
		});
		return { host };
	},
};
</script>
<style scoped>
.planet-renderer { width: 100%; height: 100%; background: radial-gradient(circle, rgba(231, 176, 116, 0.14), transparent 68%); }
.planet-renderer :deep(canvas) { display: block; width: 100%; height: 100%; }
</style>
