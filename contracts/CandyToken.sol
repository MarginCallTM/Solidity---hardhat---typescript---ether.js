// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title CandyToken
 * @dev Token ERC20 avec fonctions de mint, burn et buyTokens.
 */
contract CandyToken is ERC20, Ownable {
    uint256 public constant MAX_SUPPLY = 100 * 10 ** 18; // 100 tokens max
    uint256 public mintable_amount = MAX_SUPPLY;
    mapping(address => bool) public hasClaimed;

    constructor() ERC20("CandyToken", "CNDY") Ownable(msg.sender) {}

    function mint(address to, uint256 amount) public onlyOwner {
        require(totalSupply() + amount <= MAX_SUPPLY, "Max supply reached");
        _mint(to, amount);
    }

    function publicBuyTokens(uint256 amount) external {
        buyTokens(msg.sender, amount);
    }

    function buyTokens(address buyer, uint256 amount) public onlyOwner {
        require(buyer != address(0), "Invalid buyer");
        require(amount > 0, "Amount must be greater than zero");
        require(totalSupply() + amount <= MAX_SUPPLY, "Max supply reached");
        require(amount <= mintable_amount);
        uint256 burnAmount = amount / 10; // 10% burn automatique
        uint256 mintAmount = amount;

        _mint(buyer, mintAmount);
        mintable_amount -= amount;
        if (burnAmount > 0) {
            _burn(buyer, burnAmount);
        }
    }

    function burn(uint256 amount) public {
        require(balanceOf(msg.sender) >= amount, "Not enough tokens to burn");
        _burn(msg.sender, amount);
    }

    /**
     * @dev Permet à un utilisateur de réclamer 5 tokens une seule fois.
     */
    function claim() external {
        require(!hasClaimed[msg.sender], "You already claimed your tokens");
        require(totalSupply() + 5 * 10 ** decimals() <= MAX_SUPPLY, "Max supply reached");

        hasClaimed[msg.sender] = true;
        _mint(msg.sender, 5 * 10 ** decimals());
    }

    function mintableAmount() public view returns (uint256) {
        return MAX_SUPPLY - totalSupply();
    }
}
