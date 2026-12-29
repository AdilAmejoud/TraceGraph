// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {ITraceGraph} from "./ITraceGraph.sol";

/// @dev All future modules inherit the same base. No parallel product registry.
abstract contract TraceGraphStorage is AccessControl {
    uint256 public constant MAX_ASSETS = 64;
    uint256 public constant MAX_RELATIONS = 128;

    mapping(address => ITraceGraph.Actor) internal actors;
    mapping(uint256 => ITraceGraph.Asset) internal assets;
    uint256[] internal assetIds;
    mapping(uint256 => ITraceGraph.AssemblyRelation[]) internal components;
    mapping(uint256 => ITraceGraph.AssemblyRelation[]) internal parents;
    mapping(uint256 => ITraceGraph.Defect) internal defects;
    mapping(uint256 => uint256[]) internal defectsByAsset;
    mapping(uint256 => ITraceGraph.Recall) internal recalls;
}
