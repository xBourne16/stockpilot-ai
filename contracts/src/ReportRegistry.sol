// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// @notice Records a publisher's commitment. This does not certify financial accuracy.
contract ReportRegistry {
    mapping(address => mapping(bytes32 => uint256)) public registeredAt;
    event ReportRegistered(address indexed publisher, bytes32 indexed reportHash, uint256 timestamp);
    error EmptyHash();
    error AlreadyRegistered();
    function register(bytes32 reportHash) external {
        if (reportHash == bytes32(0)) revert EmptyHash();
        if (registeredAt[msg.sender][reportHash] != 0) revert AlreadyRegistered();
        registeredAt[msg.sender][reportHash] = block.timestamp;
        emit ReportRegistered(msg.sender, reportHash, block.timestamp);
    }
}
