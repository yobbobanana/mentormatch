// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract MentorMatch {
    struct Mentor {
        address addr;
        string name;
        string expertise;
        string bio;
        uint256 sessionPrice;
        uint256 totalSessions;
        bool active;
        uint256 createdAt;
    }

    struct Session {
        address mentor;
        address mentee;
        string topic;
        uint256 scheduledAt;
        bool completed;
        bool paid;
        uint256 amount;
        uint256 timestamp;
    }

    mapping(address => Mentor) public mentors;
    address[] public mentorList;
    Session[] public sessions;
    mapping(address => uint256[]) private mySessions;
    mapping(address => uint256[]) private mentorSessions;

    function registerMentor(string calldata name, string calldata expertise, string calldata bio, uint256 sessionPrice) external {
        require(!mentors[msg.sender].active, "Already registered");
        mentors[msg.sender] = Mentor(msg.sender, name, expertise, bio, sessionPrice, 0, true, block.timestamp);
        mentorList.push(msg.sender);
    }

    function bookSession(address mentor, string calldata topic, uint256 scheduledAt) external payable returns (uint256) {
        Mentor storage m = mentors[mentor];
        require(m.active, "Not a mentor");
        require(msg.value == m.sessionPrice, "Wrong price");
        require(scheduledAt > block.timestamp, "Must be future");
        uint256 id = sessions.length;
        sessions.push(Session(mentor, msg.sender, topic, scheduledAt, false, true, msg.value, block.timestamp));
        mySessions[msg.sender].push(id);
        mentorSessions[mentor].push(id);
        return id;
    }

    function completeSession(uint256 id) external {
        Session storage s = sessions[id];
        require(s.mentor == msg.sender, "Not mentor");
        require(!s.completed, "Already completed");
        s.completed = true;
        mentors[msg.sender].totalSessions++;
        payable(msg.sender).transfer(s.amount);
    }

    function getMentor(address addr) external view returns (Mentor memory) { return mentors[addr]; }
    function getSession(uint256 id) external view returns (Session memory) { return sessions[id]; }
    function getRecentMentors(uint256 count) external view returns (Mentor[] memory) {
        uint256 total = mentorList.length;
        uint256 n = count > total ? total : count;
        Mentor[] memory result = new Mentor[](n);
        for (uint256 i = 0; i < n; i++) result[i] = mentors[mentorList[total - 1 - i]];
        return result;
    }
    function getMySessions() external view returns (uint256[] memory) { return mySessions[msg.sender]; }
    function getMentorSessions() external view returns (uint256[] memory) { return mentorSessions[msg.sender]; }
    function totalMentors() external view returns (uint256) { return mentorList.length; }
}
