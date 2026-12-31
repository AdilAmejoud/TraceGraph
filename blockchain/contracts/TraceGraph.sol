// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Assembly} from "./modules/Assembly.sol";

/// @notice Single deployment for the integrated modules.
contract TraceGraph is Assembly {
    string public constant VERSION = "0.2.0";
}
