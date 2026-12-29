// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

/// @notice Integration targets only. A declaration here does not enable a transaction.
interface ITraceGraph {
    enum Role { ADMIN, SUPPLIER, MANUFACTURER, QUALITY }
    enum AssetType { LOT, COMPONENT, PRODUCT }
    enum RecallStatus { OPEN, IN_PROGRESS, CLOSED }

    struct Actor { address account; string name; Role role; bool active; }
    struct Asset { uint256 id; AssetType kind; string name; address owner; uint256 createdAt; }
    struct AssemblyRelation { uint256 parentId; uint256 childId; uint256 quantity; }
    struct Defect { uint256 id; uint256 assetId; string description; address reporter; uint256 createdAt; }
    struct Recall {
        uint256 id;
        uint256 defectId;
        uint256[] productIds;
        RecallStatus status;
        address author;
        uint256 createdAt;
        uint256 updatedAt;
    }

    error UnknownId(uint256 id);
    error DuplicateId(uint256 id);
    error UnknownActor(address account);
    error InvalidRelation(uint256 parentId, uint256 childId);
    error InvalidStatus(RecallStatus status);
    error LimitExceeded();

    event ActorRegistered(address indexed account, Role role);
    event RoleAssigned(address indexed account, Role role);
    event ActorStatusChanged(address indexed account, bool active);
    event AssetRegistered(uint256 indexed id, address indexed owner, AssetType kind);
    event ComponentAdded(uint256 indexed parentId, uint256 indexed childId, uint256 quantity);
    event DefectReported(uint256 indexed id, uint256 indexed assetId, address indexed reporter);
    event RecallCreated(uint256 indexed id, uint256 indexed defectId, address indexed author);
    event RecallStatusUpdated(uint256 indexed id, RecallStatus status);

    function registerActor(address account, string calldata name, Role role) external;
    function assignRole(address account, Role role) external;
    function setActorActive(address account, bool active) external;
    function getActor(address account) external view returns (Actor memory);
    function registerAsset(uint256 id, AssetType kind, string calldata name) external;
    function getAsset(uint256 id) external view returns (Asset memory);
    function getAssetIds(uint256 offset, uint256 limit) external view returns (uint256[] memory);
    function addComponent(uint256 parentId, uint256 childId, uint256 quantity) external;
    function getComponents(uint256 parentId) external view returns (AssemblyRelation[] memory);
    function getParents(uint256 childId) external view returns (AssemblyRelation[] memory);
    function reportDefect(uint256 assetId, string calldata description) external returns (uint256);
    function getDefect(uint256 id) external view returns (Defect memory);
    function getDefectsByAsset(uint256 assetId) external view returns (uint256[] memory);
    function createRecall(uint256 defectId, uint256[] calldata productIds) external returns (uint256);
    function updateRecallStatus(uint256 id, RecallStatus status) external;
    function getRecall(uint256 id) external view returns (Recall memory);
}
