// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {IdentityAssets} from "./modules/IdentityAssets.sol";

/// @notice Single deployment for the integrated modules.
contract TraceGraph is IdentityAssets {
    string public constant VERSION = "0.2.0";
}
