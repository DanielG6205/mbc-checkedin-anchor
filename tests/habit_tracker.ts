import * as anchor from "@coral-xyz/anchor";
import { PublicKey, SystemProgram } from "@solana/web3.js";
import { expect } from "chai";

describe("habit_tracker", () => {
  // Configure the client to use the environment (localnet or devnet)
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  // Treat program as any to avoid TypeScript complaining about account names
  const program = anchor.workspace.HabitTracker as any;

  // The wallet used for tests (from Anchor provider)
  const user = provider.wallet.publicKey;

  // PDA for this user's streak account
  const [userStreakPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("user-streak"), user.toBuffer()],
    program.programId
  );

  it("initial check-in creates PDA and sets streak to 1", async () => {
    // Call the on-chain `check_in` instruction
    await program.methods
      .checkIn()
      .accounts({
        user,
        userStreak: userStreakPda,
        systemProgram: SystemProgram.programId,
      })
      .rpc();

    // Fetch the on-chain UserStreak account
    const account = await program.account.userStreak.fetch(userStreakPda);
    // If VSCode still underlines, you can also write:
    // const account = await program.account["userStreak"].fetch(userStreakPda);

    // Check the fields
    expect(account.user.toBase58()).to.equal(user.toBase58());
    expect(Number(account.streakCount)).to.equal(1);
    expect(Number(account.lastCheckIn)).to.be.greaterThan(0);
  });

  it("second check-in on same day should fail", async () => {
    try {
      await program.methods
        .checkIn()
        .accounts({
          user,
          userStreak: userStreakPda,
          systemProgram: SystemProgram.programId,
        })
        .rpc();

      // If we got here, no error was thrown, which is wrong
      expect.fail("Expected AlreadyCheckedInToday error");
    } catch (err: any) {
      // Anchor custom error surfaced as message or error code
      const msg = err.error?.errorMessage || err.toString();

      // The Rust error has message "You already checked in today"
      expect(msg).to.contain("You already checked in today");
    }
  });
}); // file ends here
