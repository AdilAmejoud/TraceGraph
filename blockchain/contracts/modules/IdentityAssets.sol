// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {TraceGraphStorage} from "../shared/TraceGraphStorage.sol";
import {ITraceGraph as TG} from "../shared/ITraceGraph.sol";

abstract contract IdentityAssets is TraceGraphStorage {
    bytes32 public constant SUPPLIER_ROLE = keccak256("SUPPLIER_ROLE");
    bytes32 public constant MANUFACTURER_ROLE = keccak256("MANUFACTURER_ROLE");
    bytes32 public constant QUALITY_ROLE = keccak256("QUALITY_ROLE");

    error InvalidAccount();
    error DuplicateActor(address account);
    error InvalidName();
    error InvalidId();
    error SelfAdministration();
    error UseActorRegistry();
    error AssetForbidden(address account, TG.AssetType kind);

    constructor() {
        _register(msg.sender, "Administrateur", TG.Role.ADMIN);
    }

    function _role(TG.Role role) private pure returns (bytes32) {
        if (role == TG.Role.ADMIN) return DEFAULT_ADMIN_ROLE;
        if (role == TG.Role.SUPPLIER) return SUPPLIER_ROLE;
        if (role == TG.Role.MANUFACTURER) return MANUFACTURER_ROLE;
        return QUALITY_ROLE;
    }

    // All role changes must also update the actor record. Keep the inherited
    // selectors but disallow standalone permission changes, even for admins.
    function grantRole(bytes32 role, address) public view override onlyRole(getRoleAdmin(role)) {
        revert UseActorRegistry();
    }

    function revokeRole(bytes32 role, address) public view override onlyRole(getRoleAdmin(role)) {
        revert UseActorRegistry();
    }

    function renounceRole(bytes32, address) public pure override {
        revert UseActorRegistry();
    }

    function _validateName(string memory name) private pure {
        bytes memory value = bytes(name);
        if (value.length > 96) revert InvalidName();
        for (uint256 i; i < value.length; ++i) {
            if (uint8(value[i]) > 32) return;
        }
        revert InvalidName();
    }

    function _register(address account, string memory name, TG.Role role) private {
        if (account == address(0)) revert InvalidAccount();
        if (actors[account].account != address(0)) revert DuplicateActor(account);
        _validateName(name);
        actors[account] = TG.Actor(account, name, role, true);
        _grantRole(_role(role), account);
        emit TG.ActorRegistered(account, role);
    }

    function registerActor(address account, string calldata name, TG.Role role)
        external onlyRole(DEFAULT_ADMIN_ROLE)
    {
        _register(account, name, role);
    }

    function _actor(address account) private view returns (TG.Actor storage actor) {
        actor = actors[account];
        if (actor.account == address(0)) revert TG.UnknownActor(account);
    }

    function getActor(address account) external view returns (TG.Actor memory) {
        return _actor(account);
    }

    function assignRole(address account, TG.Role role) external onlyRole(DEFAULT_ADMIN_ROLE) {
        // An admin cannot accidentally leave the registry without an active admin.
        if (account == msg.sender) revert SelfAdministration();
        TG.Actor storage actor = _actor(account);
        if (actor.role == role) return;
        if (actor.active) {
            _revokeRole(_role(actor.role), account);
            _grantRole(_role(role), account);
        }
        actor.role = role;
        emit TG.RoleAssigned(account, role);
    }

    function setActorActive(address account, bool active) external onlyRole(DEFAULT_ADMIN_ROLE) {
        if (account == msg.sender) revert SelfAdministration();
        TG.Actor storage actor = _actor(account);
        if (actor.active == active) return;
        actor.active = active;
        if (active) _grantRole(_role(actor.role), account);
        else _revokeRole(_role(actor.role), account);
        emit TG.ActorStatusChanged(account, active);
    }

    function registerAsset(uint256 id, TG.AssetType kind, string calldata name) external {
        bool source = hasRole(SUPPLIER_ROLE, msg.sender) && kind != TG.AssetType.PRODUCT;
        bool manufactured = hasRole(MANUFACTURER_ROLE, msg.sender) && kind != TG.AssetType.LOT;
        if (!source && !manufactured) revert AssetForbidden(msg.sender, kind);
        if (id == 0) revert InvalidId();
        if (assets[id].id != 0) revert TG.DuplicateId(id);
        if (assetIds.length >= MAX_ASSETS) revert TG.LimitExceeded();
        _validateName(name);
        assets[id] = TG.Asset(id, kind, name, msg.sender, block.timestamp);
        assetIds.push(id);
        emit TG.AssetRegistered(id, msg.sender, kind);
    }

    function getAsset(uint256 id) external view returns (TG.Asset memory) {
        if (assets[id].id == 0) revert TG.UnknownId(id);
        return assets[id];
    }

    function getAssetIds(uint256 offset, uint256 limit) external view returns (uint256[] memory) {
        if (limit == 0 || limit > MAX_ASSETS) revert TG.LimitExceeded();
        if (offset >= assetIds.length) return new uint256[](0);
        uint256 count = assetIds.length - offset;
        if (count > limit) count = limit;
        uint256[] memory ids = new uint256[](count);
        for (uint256 i; i < count; ++i) ids[i] = assetIds[offset + i];
        return ids;
    }
}
