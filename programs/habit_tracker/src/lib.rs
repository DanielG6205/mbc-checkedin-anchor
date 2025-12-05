use anchor_lang::prelude::*;

declare_id!("5LUTNxDrGRDwzUPxwrrB93Qb3qpGWaLHGsSvcpAGw1X6");

#[program]
pub mod habit_tracker {
    use super::*;

    pub fn check_in(ctx: Context<CheckIn>) -> Result<()> {
        let user = &ctx.accounts.user;
        let user_streak = &mut ctx.accounts.user_streak;

        let clock = Clock::get()?;
        let now = clock.unix_timestamp;
        let current_day = now / 86_400;

        if user_streak.streak_count > 0 {
            let last_day = user_streak.last_check_in / 86_400;

            if current_day == last_day {
                return err!(HabitError::AlreadyCheckedInToday);
            }

            if current_day == last_day + 1 {
                user_streak.streak_count += 1;
            } else {
                user_streak.streak_count = 1;
            }
        } else {
            user_streak.streak_count = 1;
        }

        user_streak.user = user.key();
        user_streak.last_check_in = now;

        Ok(())
    }
}

#[derive(Accounts)]
pub struct CheckIn<'info> {
    #[account(mut)]
    pub user: Signer<'info>,

    #[account(
        init_if_needed,
        payer = user,
        space = UserStreak::SPACE,
        seeds = [b"user-streak", user.key().as_ref()],
        bump
    )]
    pub user_streak: Account<'info, UserStreak>,

    pub system_program: Program<'info, System>,
}

#[account]
pub struct UserStreak {
    pub user: Pubkey,
    pub streak_count: u64,
    pub last_check_in: i64,
}

impl UserStreak {
    pub const SPACE: usize = 8 + 32 + 8 + 8;
}

#[error_code]
pub enum HabitError {
    #[msg("You already checked in today!")]
    AlreadyCheckedInToday,
}
