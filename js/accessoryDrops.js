// Match sidebar icons to the 3D accessories.
// Numbers correspond to the order of addAccessory() calls.

const icons = {
    'greenhat.png': [1],
    'pinkhat.png': [0],
    'flowerhat.png': [2],
    'brownhat.png': [3],
    'greenscarf.png': [5],
    'pinkscarf.png': [4],
    'redgloves.png': [6, 7],
    'yellowgloves.png': [8, 9],
    'crown.png': [10]
};

export function createDrops(
    THREE,
    scene,
    accessories,
    floorY,
    globe,
    snowFloor
) {
    const pending = new Set();

    const center = globe.position;
    const radius = globe.geometry.parameters.radius;
    const floorRadius = snowFloor.geometry.parameters.radiusTop;

    // Request an accessory from the sidebar
    function request(filename) {
        const key = filename.split('/').pop().toLowerCase();

        if (!icons[key]) {
            console.warn('Unknown accessory:', key);
            return;
        }

        pending.add(key);
    }

    // Calculate the dimensions of each accessory
    function measure(item) {
        const box = new THREE.Box3().setFromObject(item);
        const size = box.getSize(new THREE.Vector3());

        const data = item.userData;

        data.restY = floorY + item.position.y - box.min.y;
        data.width = size.x;
        data.pad = Math.hypot(size.x, size.z) / 2;
        data.height = size.y;
    }

    // Drop accessories into the globe
    function launch(items) {
        items.forEach(measure);

        // Keep matching mittens together
        const gap = items.length === 2
            ? (items[0].userData.width +
               items[1].userData.width) / 2 + 0.45
            : 0;

        const pad = Math.max(
            ...items.map(a => a.userData.pad)
        ) + gap / 2;

        // Keep accessories away from the edge and snowman
        const outer = Math.max(0, floorRadius - pad - 0.6);
        const inner = Math.min(outer, 5.5 + pad);

        let best = -Infinity;
        let x = 0;
        let z = 0;

        // Find a random, relatively empty landing position
        for (let i = 0; i < 36; i++) {
            const angle = (Math.random() - 0.5) * 2.45;
            const r = inner + Math.random() * (outer - inner);

            const tx = center.x + r * Math.sin(angle);
            const tz = center.z + r * Math.cos(angle);

            let score = 1;

            for (const other of accessories) {
                if (
                    other.parent !== scene ||
                    other.userData.attached ||
                    items.includes(other)
                ) {
                    continue;
                }

                const p = other.userData.fall
                    ? other.userData.startPosition
                    : other.position;

                score = Math.min(
                    score,
                    Math.hypot(tx - p.x, tz - p.z)
                    - pad - other.userData.pad
                );
            }

            if (score > best) {
                best = score;
                x = tx;
                z = tz;
            }

            if (score >= 1) break;
        }

        // Calculate starting height inside the globe
        const height = Math.max(
            ...items.map(a => a.userData.height)
        );

        const startRadius =
            Math.hypot(x - center.x, z - center.z)
            * 0.42 + pad;

        const top = center.y + Math.sqrt(
            Math.max(0, radius ** 2 - startRadius ** 2)
        ) - height - 0.5;

        // Gentle sideways movement while falling
        const sway = (Math.random() - 0.5) * 1.2;

        items.forEach((item, i) => {
            const d = item.userData;

            const offset =
                (i - (items.length - 1) / 2) * gap;

            // Store the final landing position
            d.startPosition.set(
                x + offset,
                d.restY,
                z
            );

            // Start near the top of the globe
            item.position.set(
                center.x + (x - center.x) * 0.42 + offset,
                top + d.restY - floorY,
                center.z + (z - center.z) * 0.42
            );

            d.velocity = 0;

            d.fall = {
                from: item.position.clone(),
                sway
            };

            scene.add(item);
        });
    }

    // Update accessory movement and gravity
    function update(delta, dragged) {

        // Process clicked sidebar icons
        for (const key of pending) {
            const group = icons[key].map(
                i => accessories[i]
            );

            // Wait until the models have loaded
            if (group.some(a => !a || !a.children.length)) {
                continue;
            }

            pending.delete(key);

            // Prevent duplicate accessories
            const available = group.filter(
                a => a.parent !== scene
            );

            if (available.length) {
                launch(available);
            }
        }

        for (const item of accessories) {
            const d = item.userData;

            // Ignore hidden, dragged or equipped accessories
            if (
                item.parent !== scene ||
                item === dragged ||
                d.attached
            ) {
                continue;
            }

            // Gravity
            if (item.position.y > d.restY) {
                d.velocity -= 15 * delta;
                item.position.y += d.velocity * delta;
            }

            // Smooth drifting towards the landing position
            if (d.fall) {
                const { from, sway } = d.fall;

                const t = Math.min(
                    1,
                    Math.sqrt(
                        Math.max(
                            0,
                            (from.y - item.position.y) /
                            Math.max(0.001, from.y - d.restY)
                        )
                    )
                );

                const u = 1 - (1 - t) ** 3;

                item.position.x =
                    from.x +
                    (d.startPosition.x - from.x) * u +
                    sway * Math.sin(t * Math.PI * 2);

                item.position.z =
                    from.z +
                    (d.startPosition.z - from.z) * u;
            }

            // Stop when the accessory reaches the snow
            if (item.position.y <= d.restY) {
                if (d.fall) {
                    item.position.copy(d.startPosition);
                }

                item.position.y = d.restY;
                d.velocity = 0;
                d.fall = null;
            }
        }
    }

    // Only allow visible, landed accessories to be selected
    function pickable() {
        return accessories.filter(
            a => a.parent === scene && !a.userData.fall
        );
    }

// Create an accessory directly from a sidebar drag
function take(filename) {

    const key = filename.split('/').pop().toLowerCase();

    if (!icons[key]) return null;

    const group = icons[key].map(i => accessories[i]);

        const available = group.filter(item =>
            item &&
            item.children.length &&
            item.parent !== scene
        );

        if (!available.length) return null;

        pending.delete(key);

        const item = available[0];

        measure(item);

        item.userData.velocity = 0;
        item.userData.fall = null;
        item.userData.attached = false;

        item.position.y = item.userData.restY;

        scene.add(item);

        return item;
    }

    return { request, update, pickable, take };
}