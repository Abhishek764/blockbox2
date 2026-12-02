// SPDX-License-Identifier: GPL-3.0

pragma solidity ^0.8.24;

/// @title Blockbox Upload registry
/// @notice Stores IPFS URIs per owner and an allowlist of addresses that may
///         read each owner's list. Files themselves live on IPFS and are public
///         by CID; this contract only gates access to the list of CIDs.
contract Upload {
    struct Access {
        address user;
        bool access;
    }

    mapping(address => string[]) private value;
    mapping(address => mapping(address => bool)) private ownership;
    mapping(address => Access[]) private accessList;
    /// @dev 1-based index into accessList[owner]; 0 means never shared.
    mapping(address => mapping(address => uint256)) private accessIndex;

    event FileAdded(address indexed owner, string uri, uint256 index);
    event AccessGranted(address indexed owner, address indexed user);
    event AccessRevoked(address indexed owner, address indexed user);

    /// @notice Append an IPFS URI to the caller's own list.
    function add(string calldata uri) external {
        require(bytes(uri).length > 0, "Empty URI");
        value[msg.sender].push(uri);
        emit FileAdded(msg.sender, uri, value[msg.sender].length - 1);
    }

    function allow(address user) external {
        require(user != address(0), "Zero address");
        require(user != msg.sender, "Cannot share with self");
        ownership[msg.sender][user] = true;
        uint256 idx = accessIndex[msg.sender][user];
        if (idx != 0) {
            accessList[msg.sender][idx - 1].access = true;
        } else {
            accessList[msg.sender].push(Access(user, true));
            accessIndex[msg.sender][user] = accessList[msg.sender].length;
        }
        emit AccessGranted(msg.sender, user);
    }

    function disallow(address user) external {
        require(ownership[msg.sender][user], "No access to revoke");
        ownership[msg.sender][user] = false;
        accessList[msg.sender][accessIndex[msg.sender][user] - 1].access = false;
        emit AccessRevoked(msg.sender, user);
    }

    function display(address _user) external view returns (string[] memory) {
        require(_user == msg.sender || ownership[_user][msg.sender], "You don't have access");
        return value[_user];
    }

    function shareAccess() external view returns (Access[] memory) {
        return accessList[msg.sender];
    }

    function hasAccess(address owner, address user) external view returns (bool) {
        return owner == user || ownership[owner][user];
    }
}
