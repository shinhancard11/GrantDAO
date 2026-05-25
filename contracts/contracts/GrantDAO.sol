// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract GrantDAO {
    struct Proposal {
        address applicant;
        string title;
        string description;
        uint256 requestedAmount;
        uint256 yesVotes;
        uint256 noVotes;
        bool executed;
        bool rejected;
        uint256 deadline;
        uint256 createdAt;
    }

    uint256 public treasury;
    address public admin;
    Proposal[] public proposals;
    mapping(uint256 => mapping(address => bool)) public hasVoted;
    mapping(address => uint256) public votingPower; // token-like weight
    mapping(address => uint256[]) private myProposals;

    constructor() { admin = msg.sender; }

    function fund() external payable { treasury += msg.value; }

    function setVotingPower(address user, uint256 power) external {
        require(msg.sender == admin, "Admin only");
        votingPower[user] = power;
    }

    function submit(string calldata title, string calldata description, uint256 requestedAmount, uint256 durationDays) external returns (uint256) {
        require(requestedAmount > 0, "Amount required");
        require(requestedAmount <= treasury, "Exceeds treasury");
        uint256 id = proposals.length;
        proposals.push(Proposal(msg.sender, title, description, requestedAmount, 0, 0, false, false, block.timestamp + durationDays * 1 days, block.timestamp));
        myProposals[msg.sender].push(id);
        return id;
    }

    function vote(uint256 id, bool yes) external {
        require(votingPower[msg.sender] > 0, "No voting power");
        require(!hasVoted[id][msg.sender], "Already voted");
        require(block.timestamp < proposals[id].deadline, "Voting ended");
        hasVoted[id][msg.sender] = true;
        if (yes) proposals[id].yesVotes += votingPower[msg.sender];
        else proposals[id].noVotes += votingPower[msg.sender];
    }

    function execute(uint256 id) external {
        Proposal storage p = proposals[id];
        require(block.timestamp >= p.deadline, "Voting ongoing");
        require(!p.executed && !p.rejected, "Done");
        if (p.yesVotes > p.noVotes && treasury >= p.requestedAmount) {
            p.executed = true;
            treasury -= p.requestedAmount;
            payable(p.applicant).transfer(p.requestedAmount);
        } else {
            p.rejected = true;
        }
    }

    function getProposal(uint256 id) external view returns (Proposal memory) { return proposals[id]; }
    function getMyProposals() external view returns (uint256[] memory) { return myProposals[msg.sender]; }
    function totalProposals() external view returns (uint256) { return proposals.length; }
}
