const fs = require("fs");
const path = require("path");
const hre = require("hardhat");

// Files the frontend imports. Both are committed so a fresh clone builds.
const CLIENT_SRC = path.join(__dirname, "..", "client", "src", "contracts");
const ABI_PATH = path.join(CLIENT_SRC, "Upload.abi.json");
const DEPLOYMENTS_PATH = path.join(CLIENT_SRC, "deployments.json");

async function main() {
  const Upload = await hre.ethers.getContractFactory("Upload");
  const upload = await Upload.deploy();
  await upload.deployed();

  const address = upload.address;
  const network = hre.network.name;
  const chainId = Number(
    hre.network.config.chainId || (await hre.ethers.provider.getNetwork()).chainId
  );

  console.log(`Upload deployed to ${address} on ${network} (chainId ${chainId})`);

  fs.mkdirSync(CLIENT_SRC, { recursive: true });

  const artifact = await hre.artifacts.readArtifact("Upload");
  fs.writeFileSync(ABI_PATH, JSON.stringify(artifact.abi, null, 2) + "\n");

  let deployments = {};
  if (fs.existsSync(DEPLOYMENTS_PATH)) {
    deployments = JSON.parse(fs.readFileSync(DEPLOYMENTS_PATH, "utf8"));
  }
  deployments[String(chainId)] = {
    address,
    network,
    deployedAt: new Date().toISOString(),
  };
  fs.writeFileSync(DEPLOYMENTS_PATH, JSON.stringify(deployments, null, 2) + "\n");

  console.log(`Wrote ${path.relative(process.cwd(), ABI_PATH)}`);
  console.log(`Wrote ${path.relative(process.cwd(), DEPLOYMENTS_PATH)}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
