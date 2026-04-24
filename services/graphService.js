function buildTreeStructure(rootNode, childrenMap) {
    const tree = {};
    const children = childrenMap.get(rootNode) || [];
    
    for (const child of children) {
        tree[child] = buildTreeStructure(child, childrenMap);
    }
    
    return tree;
}

function calculateDepth(node, childrenMap) {
    const children = childrenMap.get(node) || [];
    if (children.length === 0) {
        return 1;
    }
    
    let maxChildDepth = 0;
    for (const child of children) {
        maxChildDepth = Math.max(maxChildDepth, calculateDepth(child, childrenMap));
    }
    
    return 1 + maxChildDepth;
}

function processGraphData(dataList) {
    const invalidEntries = [];
    const validEdges = [];
    const seenEdges = new Set();
    const duplicateEdgesSet = new Set();

    // 1. Input Processing & 2. Duplicate Handling
    for (const item of dataList) {
        if (typeof item !== 'string') {
            invalidEntries.push(String(item));
            continue;
        }

        const trimmed = item.trim();
        const edgeRegex = /^[A-Z]->[A-Z]$/;

        if (!edgeRegex.test(trimmed)) {
            invalidEntries.push(trimmed);
            continue;
        }

        const [u, v] = trimmed.split('->');
        if (u === v) {
            invalidEntries.push(trimmed);
            continue;
        }

        if (seenEdges.has(trimmed)) {
            duplicateEdgesSet.add(trimmed);
            continue;
        }

        seenEdges.add(trimmed);
        validEdges.push({ u, v, raw: trimmed });
    }

    const duplicateEdges = Array.from(duplicateEdgesSet);

    // 3. Graph Construction
    const parentMap = new Map();
    const childrenMap = new Map();
    const uniqueNodes = new Set();

    for (const { u, v } of validEdges) {
        uniqueNodes.add(u);
        uniqueNodes.add(v);

        // Ignore if child already has a parent (first valid occurrence only)
        if (!parentMap.has(v)) {
            parentMap.set(v, u);
            
            if (!childrenMap.has(u)) {
                childrenMap.set(u, []);
            }
            childrenMap.get(u).push(v);
        }
    }

    // 4. Root Identification & 5/6. Cycle Detection/Hierarchy
    const visitedNodes = new Set();
    const hierarchies = [];

    // Find all disconnected components (Weakly Connected Components)
    for (const node of uniqueNodes) {
        if (visitedNodes.has(node)) continue;

        const componentNodes = new Set();
        const queue = [node];
        visitedNodes.add(node);
        componentNodes.add(node);

        while (queue.length > 0) {
            const current = queue.shift();

            // Check children
            const children = childrenMap.get(current) || [];
            for (const child of children) {
                if (!visitedNodes.has(child)) {
                    visitedNodes.add(child);
                    componentNodes.add(child);
                    queue.push(child);
                }
            }

            // Check parent
            const parent = parentMap.get(current);
            if (parent && !visitedNodes.has(parent)) {
                visitedNodes.add(parent);
                componentNodes.add(parent);
                queue.push(parent);
            }
        }

        // Identify root in this component (nodes with no incoming edges)
        const componentArray = Array.from(componentNodes);
        const compRoots = componentArray.filter(n => !parentMap.has(n));

        if (compRoots.length > 0) {
            // Acyclic tree structure found
            // Due to our graph construction, a component can have at most one root
            const root = compRoots[0];
            const treeStructure = buildTreeStructure(root, childrenMap);
            const depth = calculateDepth(root, childrenMap);

            hierarchies.push({
                root,
                tree: treeStructure,
                has_cycle: false,
                depth
            });
        } else {
            // Cycle detected (no root exists)
            componentArray.sort();
            const fallbackRoot = componentArray[0]; // lexicographically smallest

            hierarchies.push({
                root: fallbackRoot,
                tree: {},
                has_cycle: true,
                depth: 0 // Do not calculate depth for cyclic groups
            });
        }
    }

    // 7. Depth Calculation & 8. Summary Generation
    let totalTrees = 0;
    let totalCycles = 0;
    let maxDepth = -1;
    let largestTreeRoot = null;

    // We strip out the internal 'depth' property for the final API response
    // as it's not requested in the exact spec, but we use it for the summary.
    const cleanHierarchies = hierarchies.map(h => {
        if (h.has_cycle) {
            totalCycles++;
        } else {
            totalTrees++;
            if (h.depth > maxDepth) {
                maxDepth = h.depth;
                largestTreeRoot = h.root;
            } else if (h.depth === maxDepth) {
                if (largestTreeRoot === null || h.root < largestTreeRoot) {
                    largestTreeRoot = h.root;
                }
            }
        }

        return {
            root: h.root,
            tree: h.tree,
            ...(h.has_cycle && { has_cycle: true })
        };
    });

    return {
        hierarchies: cleanHierarchies,
        invalid_entries: invalidEntries,
        duplicate_edges: duplicateEdges,
        summary: {
            total_trees: totalTrees,
            total_cycles: totalCycles,
            largest_tree_root: largestTreeRoot
        }
    };
}

module.exports = {
    processGraphData
};
