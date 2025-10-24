# 🌟 Blockchain-Based Mood Tracking App

Welcome to a revolutionary way to track your mental health on the blockchain! This Web3 project uses the Stacks blockchain and Clarity smart contracts to create a decentralized mood tracking app. Users log their daily moods, build consistency streaks, and earn tokenized incentives (like fungible tokens or NFTs) for maintaining habits. It solves the real-world problem of mental health neglect by gamifying self-care, encouraging regular tracking to improve emotional awareness, detect patterns early, and motivate users to seek professional help when needed—all while ensuring data privacy through blockchain immutability and user-controlled access.

## ✨ Features

📅 Daily mood logging with immutable timestamps  
🔥 Streak tracking for consistent use (e.g., 7-day, 30-day milestones)  
💰 Tokenized rewards: Earn fungible tokens (e.g., MOOD tokens) for entries and streaks  
🏆 NFT badges for achievements (e.g., "Mood Master" NFT for 100 days)  
🔒 Private data storage: User-owned mood history with optional sharing  
📊 Analytics dashboard: On-chain queries for personal insights (e.g., mood trends)  
🤝 Community governance: Vote on app updates using governance tokens  
⚡ Incentives for referrals: Reward users for inviting friends  
🛡️ Anti-cheat mechanisms: Prevent fake entries via proof-of-time  

## 🛠 How It Works

**For Users**  
- Register your profile and mint an initial NFT soulbound token as your identity.  
- Log your mood daily (e.g., happy, stressed, neutral) via the mood-entry contract—each entry earns a small token reward.  
- Build streaks: The system automatically tracks consecutive days and unlocks bigger rewards or NFTs at milestones.  
- Claim rewards: Use the reward-claim contract to withdraw tokens or mint NFTs.  
- View insights: Query your mood history for patterns, all stored immutably on-chain.  
- Share selectively: Grant temporary access to your data for therapists or friends via access-control contracts.  

**For Community**  
- Participate in governance: Hold tokens to vote on features like new reward tiers or integrations.  
- Refer friends: Earn bonus tokens when new users join and start tracking.  

This setup promotes mental health by making tracking fun and rewarding, addressing issues like low adherence to wellness apps (studies show only 20-30% of users stick long-term without incentives).

## 📂 Smart Contracts Overview

This project involves 8 Clarity smart contracts for modularity, security, and scalability. Each handles a specific aspect to keep the system decentralized and efficient. Here's a breakdown:

1. **UserProfile.clar**: Manages user registration, profiles, and soulbound NFTs for identity. Functions: `register-user`, `get-profile`.  
2. **MoodEntry.clar**: Handles daily mood logging with timestamps. Functions: `log-mood`, `get-mood-history`. Ensures one entry per day per user.  
3. **StreakTracker.clar**: Tracks consistency streaks and milestones. Functions: `update-streak`, `get-streak-status`. Integrates with MoodEntry for automation.  
4. **RewardToken.clar**: SIP-010 compliant fungible token (MOOD) for incentives. Functions: `mint-tokens`, `transfer-tokens`. Rewards are minted based on entries/streaks.  
5. **AchievementNFT.clar**: SIP-009 compliant NFTs for badges. Functions: `mint-nft`, `get-nft-details`. Unlocked at streak milestones.  
6. **RewardClaim.clar**: Allows users to claim accumulated rewards. Functions: `claim-rewards`, `verify-eligibility`. Prevents double-claiming.  
7. **AccessControl.clar**: Manages data privacy and sharing. Functions: `grant-access`, `revoke-access`, `view-shared-data`. Ensures user consent for data views.  
8. **Governance.clar**: DAO-style voting for app updates. Functions: `propose-vote`, `cast-vote`, `execute-proposal`. Uses MOOD tokens for voting power.  

These contracts interact via cross-contract calls in Clarity, ensuring atomicity and security. For example, logging a mood in MoodEntry triggers a call to StreakTracker and RewardToken.

## 🚀 Getting Started

1. Set up a Stacks wallet (e.g., Hiro Wallet).  
2. Deploy the contracts using Clarity tools (e.g., Clarinet for testing).  
3. Build a frontend dApp (e.g., with React and @stacks/connect) to interact with the contracts.  
4. Test locally: Use Clarinet to simulate mood logs and reward claims.  

## 🔮 Future Enhancements

- Integrate with wearables for auto-mood detection (via oracles).  
- Partnerships with mental health orgs for verified therapist access.  
- Cross-chain rewards using sBTC or other bridges.  