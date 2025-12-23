// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title PropertyRegistry
 * @dev A smart contract for managing property registrations
 * @author Web3 Development Team
 */
contract PropertyRegistry is Ownable {
    struct Property {
        uint256 id;
        string name;
        uint256 value;
        bool active;
        address creator;
        uint256 createdAt;
        uint256 updatedAt;
    }

    mapping(uint256 => Property) private properties;
    uint256 private nextPropertyId;
    uint256 public totalProperties;

    // Events
    event PropertyCreated(
        uint256 indexed id,
        string name,
        uint256 value,
        address indexed creator
    );
    
    event PropertyUpdated(
        uint256 indexed id,
        uint256 value,
        bool active,
        address indexed updater
    );

    /**
     * @dev Constructor sets the deployer as the initial owner
     * @param initialOwner Address of the initial owner
     */
    constructor(address initialOwner) Ownable(initialOwner) {
        nextPropertyId = 1;
        totalProperties = 0;
    }

    /**
     * @dev Creates a new property in the registry
     * @param name The name of the property
     * @param value The initial value of the property
     * @return propertyId The ID of the created property
     */
    function createProperty(
        string calldata name,
        uint256 value
    ) external onlyOwner returns (uint256) {
        require(bytes(name).length > 0, "PropertyRegistry: Property name cannot be empty");
        require(value > 0, "PropertyRegistry: Property value must be greater than 0");

        uint256 propertyId = nextPropertyId;
        
        properties[propertyId] = Property({
            id: propertyId,
            name: name,
            value: value,
            active: true,
            creator: msg.sender,
            createdAt: block.timestamp,
            updatedAt: block.timestamp
        });

        nextPropertyId++;
        totalProperties++;

        emit PropertyCreated(propertyId, name, value, msg.sender);

        return propertyId;
    }

    /**
     * @dev Updates an existing property's value and active status
     * @param id The ID of the property to update
     * @param newValue The new value for the property
     * @param active Whether the property should be active
     */
    function updateProperty(
        uint256 id,
        uint256 newValue,
        bool active
    ) external onlyOwner {
        require(id > 0 && id < nextPropertyId, "PropertyRegistry: Invalid property ID");
        require(newValue > 0, "PropertyRegistry: Property value must be greater than 0");

        Property storage property = properties[id];
        require(bytes(property.name).length > 0, "PropertyRegistry: Property does not exist");

        property.value = newValue;
        property.active = active;
        property.updatedAt = block.timestamp;

        emit PropertyUpdated(id, newValue, active, msg.sender);
    }

    /**
     * @dev Retrieves property information by ID
     * @param id The ID of the property to retrieve
     * @return Property struct containing all property information
     */
    function getProperty(uint256 id) external view returns (Property memory) {
        require(id > 0 && id < nextPropertyId, "PropertyRegistry: Invalid property ID");
        
        Property memory property = properties[id];
        require(bytes(property.name).length > 0, "PropertyRegistry: Property does not exist");
        
        return property;
    }

    /**
     * @dev Checks if a property exists and is active
     * @param id The ID of the property to check
     * @return bool indicating if the property exists and is active
     */
    function isPropertyActive(uint256 id) external view returns (bool) {
        if (id == 0 || id >= nextPropertyId) {
            return false;
        }
        
        Property memory property = properties[id];
        return bytes(property.name).length > 0 && property.active;
    }

    /**
     * @dev Returns the next property ID that will be assigned
     * @return uint256 The next property ID
     */
    function getNextPropertyId() external view returns (uint256) {
        return nextPropertyId;
    }

    /**
     * @dev Retrieves basic property information (gas-optimized version)
     * @param id The ID of the property to retrieve
     * @return name The property name
     * @return value The property value
     * @return active Whether the property is active
     */
    function getPropertyBasic(uint256 id) external view returns (
        string memory name,
        uint256 value,
        bool active
    ) {
        require(id > 0 && id < nextPropertyId, "PropertyRegistry: Invalid property ID");
        
        Property memory property = properties[id];
        require(bytes(property.name).length > 0, "PropertyRegistry: Property does not exist");
        
        return (property.name, property.value, property.active);
    }
}