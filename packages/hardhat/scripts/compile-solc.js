const fs = require("fs");
const path = require("path");
const solc = require("solc");

const HARDHAT_DIR = path.resolve(__dirname, "..");
const CONTRACTS_DIR = path.join(HARDHAT_DIR, "contracts");
const ARTIFACT_OUT = path.join(HARDHAT_DIR, "artifacts", "DiceGame.json");

function findImport(importPath) {
  const candidates = [
    path.join(CONTRACTS_DIR, importPath),
    path.join(HARDHAT_DIR, "node_modules", importPath),
    path.join(HARDHAT_DIR, "..", "..", "node_modules", importPath),
  ];
  for (const file of candidates) {
    if (fs.existsSync(file)) return { contents: fs.readFileSync(file, "utf8") };
  }
  // Also allow resolving via Node module resolution (e.g. hoisted node_modules)
  try {
    const resolved = require.resolve(importPath, { paths: [HARDHAT_DIR] });
    return { contents: fs.readFileSync(resolved, "utf8") };
  } catch (e) {
    return { error: `File not found: ${importPath}` };
  }
}

function compile(files = ["DiceGame.sol"]) {
  const sources = {};
  for (const rel of files) {
    sources[rel] = { content: fs.readFileSync(path.join(CONTRACTS_DIR, rel), "utf8") };
  }
  const input = {
    language: "Solidity",
    sources,
    settings: {
      optimizer: { enabled: true, runs: 200 },
      evmVersion: "paris",
      outputSelection: {
        "*": { "*": ["abi", "evm.bytecode.object", "evm.deployedBytecode.object"] },
      },
    },
  };
  const output = JSON.parse(solc.compile(JSON.stringify(input), { import: findImport }));
  const errors = (output.errors || []).filter((e) => e.severity === "error");
  if (errors.length > 0) {
    throw new Error(errors.map((e) => e.formattedMessage).join("\n"));
  }
  return output.contracts;
}

function writeArtifact() {
  const compiled = compile(["DiceGame.sol"]);
  const contract = compiled["DiceGame.sol"].DiceGame;
  const artifact = {
    address: "",
    abi: contract.abi,
    bytecode: `0x${contract.evm.bytecode.object}`,
  };
  fs.mkdirSync(path.dirname(ARTIFACT_OUT), { recursive: true });
  fs.writeFileSync(ARTIFACT_OUT, `${JSON.stringify(artifact, null, 2)}\n`);
  return artifact;
}

if (require.main === module) {
  const artifact = writeArtifact();
  console.log(
    `Compiled DiceGame.sol (${artifact.abi.length} ABI entries, ${
      (artifact.bytecode.length - 2) / 2
    } bytes) -> artifacts/DiceGame.json`
  );
}

module.exports = { compile, writeArtifact };
