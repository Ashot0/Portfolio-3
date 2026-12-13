export const categories = [
	{ id: 'all', label: 'All' },
	{ id: 'web', label: 'Web & services' },
	{ id: 'mobile', label: 'Mobile' },
	{ id: 'desktop', label: 'Desktop' },
	{ id: 'games', label: 'Games' },
	{ id: 'ai', label: 'AI' },
];

export function deduplicateProjects(projects) {
	return projects.filter((project, index, list) =>
		list.findIndex((entry) => entry.name === project.name && entry.live === project.live) === index
	);
}

export function filterProjects(projects, category) {
	return projects.filter((project) => category === 'all' || (project.platform || 'web') === category);
}

export function createFilters(projects) {
	return categories.map((category) => ({ ...category, count: filterProjects(projects, category.id).length }))
		.filter((category) => category.count > 0);
}

export function getSceneHeight(count, reducedMotion) {
	return reducedMotion ? 'auto' : (100 + Math.max(0, count - 1) * 45) + 'vh';
}


export function createPlanetLibrary(projects) {
	let start = 0;
	return createFilters(projects).filter(category => category.id !== 'all').map(category => {
		const cards = filterProjects(projects, category.id);
		const planet = { ...category, projects: cards, start, end: start + Math.max(1, cards.length - 1) };
		start = planet.end + 1.25;
		return planet;
	});
}

export function getLibraryFrame(planets, position) {
	if (!planets.length) return { planetIndex: 0, cardPosition: 0, transition: 0, nextIndex: null };
	let value = Math.max(0, Math.min(position, planets[planets.length - 1].end));
	// Browser scroll positions can round the destination by a fraction of a pixel.
	for (const planet of planets) {
		if (Math.abs(value - planet.start) < 0.01) value = planet.start;
		if (Math.abs(value - planet.end) < 0.01) value = planet.end;
	}
	for (let index = 0; index < planets.length; index++) {
		const planet = planets[index];
		if (value <= planet.end || index === planets.length - 1) {
			return { planetIndex: index, cardPosition: Math.min(value - planet.start, planet.projects.length - 1), transition: 0, nextIndex: null };
		}
		if (value < planets[index + 1].start) {
			return { planetIndex: index, cardPosition: planet.projects.length - 1, transition: (value - planet.end) / (planets[index + 1].start - planet.end), nextIndex: index + 1 };
		}
	}
}

export function getWorldState(phase, radius, height, visible) {
	const angle = phase * Math.PI / 3;
	return {
		x: Math.sin(angle) * radius,
		y: (1 - Math.cos(angle)) * height * 0.12,
		z: (Math.cos(angle) - 1) * radius,
		rotationZ: 0,
		rotationY: -phase * 16,
		scale: 1,
		autoAlpha: visible ? Math.min(1, (1 - Math.abs(phase)) * 4) : 0,
	};
}

export function getLibrarySnapPosition(planets, position) {
	if (!planets.length) return 0;
	const value = Math.max(0, Math.min(position, planets[planets.length - 1].end));
	for (let index = 0; index < planets.length - 1; index++) {
		const end = planets[index].end;
		const start = planets[index + 1].start;
		if (value > end && value < start) return value - end < start - value ? end : start;
	}
	return value;
}

export function getOrbitLayout(viewportWidth, viewportHeight, cardWidth, measuredCardHeight, availableHeight) {
	const width = Math.max(1, viewportWidth);
	const height = Math.max(1, viewportHeight);
	const size = Math.max(1, cardWidth);
	const radius = Math.max((size + 48) / Math.sin(Math.PI / 5), width * 0.46);
	const capacity = Math.max(4, Math.floor(Math.PI / Math.atan((size + 24) / (2 * radius))));
	const step = 360 / capacity;
	const cardHeight = measuredCardHeight || (height <= 650 ? 340 : Math.min(500, Math.max(400, height * 0.58)));
	const perspective = 2400;
	const frontDepth = 96;
	const space = Math.max(1, availableHeight ?? height - 240);
	const frontScale = perspective / (perspective + frontDepth);
	const verticalRadius = Math.min(radius * 0.6, height * 0.17, Math.max(12, (space / frontScale - cardHeight) / 2 - 16));
	const tilt = Math.acos(Math.min(1, verticalRadius / radius)) * 180 / Math.PI;
	// Keep the reading position close to the camera at every viewport width.
	const depth = -Math.sqrt(radius * radius - verticalRadius * verticalRadius) - frontDepth;
	const planetSize = Math.min(1300, space * 2, width * 2);
	return { radius, capacity, step, verticalRadius, tilt, depth, perspective, planetSize };
}

export function getCardOrbitState(index, position, step = 36, count = Infinity) {
	const capacity = Math.max(1, Math.round(360 / step));
	let virtualIndex = index;
	let visible;
	if (Number.isFinite(count) && count >= capacity) {
		const start = Math.floor(position - (capacity - 1) / 2);
		virtualIndex = index + Math.ceil((start - index) / count) * count;
		visible = virtualIndex < start + capacity;
	} else {
		visible = Number.isFinite(count) || Math.abs((position - index) * step) < 180;
	}
	const degrees = (position - virtualIndex) * step;
	const front = Math.cos(degrees * Math.PI / 180) >= 0;
	return {
		front,
		orbit: { rotationZ: 90 + degrees, autoAlpha: visible ? 1 : 0 },
		card: { xPercent: -50, yPercent: -50, rotationX: -90, rotationY: 360, rotationZ: -90, pointerEvents: visible && front ? 'auto' : 'none' },
	};
}

export function getWorldPhase(index, frame) {
	if (!frame.transition) return { visible: index === frame.planetIndex, phase: 0 };
	if (index === frame.planetIndex && frame.transition < 0.5) return { visible: true, phase: -frame.transition * 2 };
	if (index === frame.nextIndex && frame.transition >= 0.5) return { visible: true, phase: (1 - frame.transition) * 2 };
	return { visible: false, phase: 1 };
}
