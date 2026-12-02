const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Upload", function () {
  let upload;
  let owner;
  let alice;
  let bob;

  beforeEach(async function () {
    [owner, alice, bob] = await ethers.getSigners();
    const Upload = await ethers.getContractFactory("Upload");
    upload = await Upload.deploy();
    await upload.deployed();
  });

  it("stores URIs under the caller only", async function () {
    await expect(upload.connect(owner).add("ipfs://a"))
      .to.emit(upload, "FileAdded")
      .withArgs(owner.address, "ipfs://a", 0);
    await upload.connect(alice).add("ipfs://b");

    expect(await upload.connect(owner).display(owner.address)).to.deep.equal(["ipfs://a"]);
    expect(await upload.connect(alice).display(alice.address)).to.deep.equal(["ipfs://b"]);
  });

  it("rejects empty URIs", async function () {
    await expect(upload.add("")).to.be.revertedWith("Empty URI");
  });

  it("blocks reads without access", async function () {
    await upload.add("ipfs://a");
    await expect(upload.connect(alice).display(owner.address)).to.be.revertedWith(
      "You don't have access"
    );
  });

  it("grants, revokes and re-grants access without duplicating entries", async function () {
    await upload.add("ipfs://a");

    await expect(upload.allow(alice.address))
      .to.emit(upload, "AccessGranted")
      .withArgs(owner.address, alice.address);
    expect(await upload.connect(alice).display(owner.address)).to.deep.equal(["ipfs://a"]);
    expect(await upload.hasAccess(owner.address, alice.address)).to.equal(true);

    await expect(upload.disallow(alice.address))
      .to.emit(upload, "AccessRevoked")
      .withArgs(owner.address, alice.address);
    await expect(upload.connect(alice).display(owner.address)).to.be.reverted;

    await upload.allow(alice.address);
    await upload.allow(bob.address);
    const list = await upload.shareAccess();
    expect(list.length).to.equal(2);
    expect(list[0].user).to.equal(alice.address);
    expect(list[0].access).to.equal(true);
    expect(list[1].user).to.equal(bob.address);
  });

  it("validates allow/disallow inputs", async function () {
    await expect(upload.allow(ethers.constants.AddressZero)).to.be.revertedWith("Zero address");
    await expect(upload.allow(owner.address)).to.be.revertedWith("Cannot share with self");
    await expect(upload.disallow(alice.address)).to.be.revertedWith("No access to revoke");
  });
});
