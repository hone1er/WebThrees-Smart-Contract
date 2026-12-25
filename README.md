# Web Threes Dice Game Smart Contract

Secure Solidity smart contract (`DiceGame.sol`) for [Web Threes](https://github.com/hone1er/threes) — a multiplayer dice betting game where players roll 5 dice, 3s count as 0, and the lowest score takes the pot.

## Security Improvements

The original prototype contract had several critical vulnerabilities (paying the room creator instead of the winner, allowing any wallet to submit arbitrary scores, unequal bets, push-payment DoS, and permanently locked pots when a player went AFK). `packages/hardhat/contracts/DiceGame.sol` addresses all of them:

- **EIP-712 referee settlement:** Players no longer submit self-reported scores. Once all turns finish, the game server signs an EIP-712 `Settlement(gameId, round, scoresHash, deadline)` payload verified on-chain with OpenZeppelin `EIP712` + `ECDSA.recover`.
- **Correct payouts & even tie splitting:** Derives winners on-chain from the signed scores (`<= 30`), pays the true lowest scorer(s), and splits ties evenly with zero trapped dust.
- **Equal stakes & clean exits:** The first bet sets the table stake for that round and subsequent players must match it. Supports 1-transaction `createGame()` and `joinGame(gameId)`, `cancelBet(gameId)`, `leaveGame(gameId)`, and host-only `kickPlayer(gameId, player)` between rounds with automatic refunds.
- **Reentrancy & DoS protection:** Uses `ReentrancyGuard`, Checks-Effects-Interactions, and bounded-gas payouts that automatically fall back to a pull-payment `claimable` balance (`withdraw()`) if a smart-contract wallet rejects ETH.
- **Trustless timeout refunds:** If an in-progress round is never settled within `roundTimeout` (default `3600s`), any player can call `claimTimeoutRefund(gameId)` directly on-chain to refund all bets.

## Compile, Test & Deploy (Sepolia)

```sh
cd packages/hardhat
npm install
npm run compile:solc
npm run test:security

# Deploy to Sepolia (writes ABI & address to packages/hardhat/artifacts/DiceGame.json)
DEPLOYER_PRIVATE_KEY=0x... REFEREE_PRIVATE_KEY=0x... npm run deploy:sepolia
```

Copy the generated `artifacts/DiceGame.json` into `src/components/DiceGame.json` in the [threes](https://github.com/hone1er/threes) app repository and run the game server with the matching `REFEREE_PRIVATE_KEY`.
