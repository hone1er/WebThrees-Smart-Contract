// deploy/00_deploy_your_contract.js

const { ethers } = require("hardhat");

module.exports = async ({ getNamedAccounts, deployments }) => {
  const { deploy } = deployments;
  const { deployer } = await getNamedAccounts();

  const refereeAddress =
    process.env.REFEREE_ADDRESS ||
    (process.env.REFEREE_PRIVATE_KEY
      ? new ethers.Wallet(process.env.REFEREE_PRIVATE_KEY).address
      : deployer);
  const roundTimeout = Number(process.env.ROUND_TIMEOUT || 3600);

  await deploy("DiceGame", {
    from: deployer,
    args: [refereeAddress, roundTimeout],
    log: true,
    waitConfirmations: 2,
  });

  if (process.env.OWNER_ADDRESS) {
    const diceGame = await ethers.getContract("DiceGame", deployer);
    await diceGame.transferOwnership(process.env.OWNER_ADDRESS);
  }
};
module.exports.tags = ["DiceGame"];
