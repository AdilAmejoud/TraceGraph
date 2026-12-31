// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {IdentityAssets} from "./IdentityAssets.sol";
import {ITraceGraph as TG} from "../shared/ITraceGraph.sol";

/// @notice Append-only composition of assets from the shared registry.
abstract contract Assembly is IdentityAssets {
    function addComponent(uint256 parentId, uint256 childId, uint256 quantity) external {
        TG.Asset storage parent = _registered(parentId);
        TG.Asset storage child = _registered(childId);
        TG.Actor storage actor = actors[msg.sender];
        if (parent.owner != msg.sender || !actor.active || actor.role != TG.Role.MANUFACTURER
            || !hasRole(MANUFACTURER_ROLE, msg.sender)) {
            revert TG.InvalidRelation(parentId, childId);
        }
        if (parent.kind == TG.AssetType.LOT || child.kind == TG.AssetType.PRODUCT
            || quantity == 0 || parentId == childId) {
            revert TG.InvalidRelation(parentId, childId);
        }

        TG.AssemblyRelation[] storage outgoing = components[parentId];
        for (uint256 i; i < outgoing.length; ++i) {
            if (outgoing[i].childId == childId) revert TG.InvalidRelation(parentId, childId);
        }

        // Count each edge once using the shared index, without adding a storage slot.
        uint256 total;
        for (uint256 i; i < assetIds.length; ++i) {
            total += components[assetIds[i]].length;
        }
        if (total >= MAX_RELATIONS) revert TG.LimitExceeded();
        if (_reaches(childId, parentId)) revert TG.InvalidRelation(parentId, childId);

        TG.AssemblyRelation memory relation = TG.AssemblyRelation(parentId, childId, quantity);
        outgoing.push(relation);
        parents[childId].push(relation);
        emit TG.ComponentAdded(parentId, childId, quantity);
    }

    function getComponents(uint256 parentId) external view returns (TG.AssemblyRelation[] memory) {
        _registered(parentId);
        return components[parentId];
    }

    function getParents(uint256 childId) external view returns (TG.AssemblyRelation[] memory) {
        _registered(childId);
        return parents[childId];
    }

    function _registered(uint256 id) private view returns (TG.Asset storage asset) {
        asset = assets[id];
        if (asset.id == 0) revert TG.UnknownId(id);
    }

    // Each registered asset enters the queue at most once, even on converging paths.
    // IDs can be sparse uint256 values. The queue doubles as the visited set.
    function _reaches(uint256 start, uint256 target) private view returns (bool) {
        if (components[start].length == 0) return false;
        uint256[] memory queue = new uint256[](assetIds.length);
        queue[0] = start;
        uint256 tail = 1;
        for (uint256 head; head < tail; ++head) {
            TG.AssemblyRelation[] storage edges = components[queue[head]];
            for (uint256 i; i < edges.length; ++i) {
                uint256 next = edges[i].childId;
                if (next == target) return true;
                uint256 j;
                while (j < tail && queue[j] != next) ++j;
                if (j == tail) queue[tail++] = next;
            }
        }
        return false;
    }
}
