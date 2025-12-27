# Veil

> Privacy-First Social Infrastructure on Fully Homomorphic Encryption

Veil is a decentralized social network that encrypts **decisions**, not just data. Built with Zama's fhEVM on Sepolia testnet, Veil enables privacy-preserving reputation systems, encrypted content access control, and confidential governance without revealing user metrics or voting patterns.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-blue)](https://www.typescriptlang.org/)
[![fhEVM](https://img.shields.io/badge/fhEVM-Zama-green)](https://docs.zama.ai/fhevm)
[![React](https://img.shields.io/badge/React-18.3-61DAFB?logo=react)](https://react.dev/)

---

## The Problem

Current blockchain social platforms claim privacy but expose everything:
- **Reputation scores** → Public leaderboards enable gaming and manipulation
- **Social graphs** → Fully visible connections create surveillance infrastructure
- **Voting patterns** → Transparent governance can be weaponized politically
- **Access control** → "Requires 100 reputation" reveals exact thresholds to attackers

**The Result:** Privacy theater. Data encrypted in transit, decisions made in plaintext.

---

## The Solution: Encrypted Decision Logic

Veil uses **Fully Homomorphic Encryption (FHE)** to compute access control decisions on encrypted data:

```typescript
if (userRep >= 100) { grantAccess(); }

ebool hasAccess = FHE.gte(encryptedUserRep, encryptedThreshold);
```

**Key Innovation:** Encrypt the decision-making process, not just storage.

---

## Architecture

### Tech Stack

**Frontend**
- **React 18** + **TypeScript** - Type-safe UI components
- **Vite** - Lightning-fast build tool
- **Shadcn UI** + **Tailwind CSS** - Beautiful, accessible components
- **Privy** - Wallet authentication & embedded wallets
- **Wagmi 2.x** - React hooks for Ethereum

**Blockchain & Privacy**
- **Zama fhEVM** - Fully Homomorphic Encryption VM
- **Sepolia Testnet** - Ethereum testing network
- **Viem** - TypeScript interface for Ethereum

**Storage**
- **Pinata IPFS** - Decentralized content storage
- **Local Storage** - Fallback for quick access

### Smart Contracts (Sepolia)

| Contract | Address | Purpose |
|----------|---------|---------|
| **VeilCore** | [`0x08F54cd...DEbA55`](https://sepolia.etherscan.io/address/0x08F54cd5E5B72D8a783A4FbA9aAFC592a3DEbA55) | Identity & social connections |
| **VeilCircles** | [`0x9691c81...bdAB74`](https://sepolia.etherscan.io/address/0x9691c81755205BcA7e8e7FAb64AfFf7722bdAB74) | Governance & DAO voting |
| **VeilContent** | [`0xE12948A...2D0701`](https://sepolia.etherscan.io/address/0xE12948AC0150bFB9BF2Fcc078636086e212D0701) | Conditional access control |
| **VeilMessaging** | [`0x8456cc4...5F7f41B`](https://sepolia.etherscan.io/address/0x8456cc49087c9A4C6D92c6328654E245d5F7f41B) | Private messaging |
| **VeilPosts** | [`0x0dd5819...e1Ccd8`](https://sepolia.etherscan.io/address/0x0dd5819BBBBDdE21f26402b2f53BE37aE5e1Ccd8) | Public posts |

**Network:** Sepolia (Chain ID: 11155111)
**fhEVM Relayer:** Zama Testnet Gateway

---

## Screenshots

### Messages - End-to-End Encrypted Communication
![Messages](screenshots/messages.png)
*Private messaging with encrypted read receipts*

### Settings - Privacy Controls
![Settings](screenshots/settings.png)
*Granular privacy settings and ghost mode*

### Circles - Private Governance
![Circles](screenshots/circles.png)
*DAO governance with encrypted voting*

---

## Quick Start

### Prerequisites

```bash
node >= 18.0.0
npm >= 9.0.0
```

### Installation

```bash
git clone https://github.com/ucupucup21/veil.git
cd veil

npm install

npm run dev
```

The app will open at `http://localhost:5173`

### Build for Production

```bash
npm run build

npm run preview
```

---

## Key Features

### 1. Privacy-Preserving Identity
Create anonymous identities with deterministic commitments:

```typescript
import { generateIdentityCommitment } from '@/lib/fhevm';

const commitment = generateIdentityCommitment("my-secret-seed");

await veilCore.createProfile(commitment);
```

**Key Points:**
- Identity commitment is a hash, not your address
- No KYC, no emails, pseudonymous by default
- Seed can be any string - acts like a password

### 2. Encrypted Reputation System
Build reputation without exposing scores:

```typescript
await veilCore.establishConnection(
  targetAddress,
  50,
  true
);

await veilCore.recordInteraction(targetAddress);
```

**Features:**
- Reputation grows with genuine interactions
- Ghost connections: follow without revealing
- Anti-gaming: can't optimize what you can't see

### 3. Conditional Content Access
Gate content by encrypted reputation thresholds:

```typescript
import { hashContent } from '@/lib/fhevm';
import { saveContent } from '@/lib/contentStore';

const contentHash = await hashContent("My private thoughts");
await saveContent(contentHash, "My private thoughts");

await veilContent.createPost(
  contentHash,
  true,
  [],
  100n,
  true
);
```

**Access Rules:**
- **Reputation-gated:** Minimum rep required (encrypted comparison)
- **Mutual connections:** Only friends-of-friends
- **Time-locked:** Scheduled reveals
- **Burn-to-reveal:** Permanent deletion option

### 4. Private Governance (Circles)
Create DAOs with encrypted voting:

```typescript
const descHash = await hashContent("My DAO Description");
const tx = await veilCircles.createCircle(descHash, true);

const propHash = await hashContent("Proposal: Increase treasury allocation");
await veilCircles.createProposal(
  circleId,
  propHash,
  604800n
);

await veilCircles.vote(circleId, proposalIndex, true);

await veilCircles.finalizeProposal(
  circleId,
  proposalIndex,
  yesVotes,
  noVotes,
  decryptionProof
);
```

**Privacy Guarantees:**
- Vote weights never revealed
- Only final result (PASS/FAIL) is public
- No "we were close" narratives to weaponize

### 5. Hybrid Content Storage
Automatic fallback for content availability:

```typescript
await saveContent(contentHash, content);

const content = await getContentAsync(contentHash);

const cachedContent = getContent(contentHash);
```

**Storage Strategy:**
- **Primary:** Pinata IPFS (decentralized, permanent)
- **Fallback:** Browser localStorage (instant access)
- **Hashes:** On-chain (integrity verification)

---

## Usage Examples

### Complete Flow: Post Creation to Access

```typescript
import { usePrivy } from '@privy-io/react-auth';
import { useVeilContent } from '@/hooks/useVeilContent';
import { hashContent } from '@/lib/fhevm';
import { saveContent } from '@/lib/contentStore';

function CreatePost() {
  const { authenticated } = usePrivy();
  const { createPost, isPending } = useVeilContent();

  const handlePost = async () => {
    const content = "This is my private thought";

    const contentHash = await hashContent(content);

    await saveContent(contentHash, content);

    await createPost(
      contentHash,
      true,
      [],
      50n,
      false
    );
  };

  return (
    <button onClick={handlePost} disabled={isPending}>
      {isPending ? "Creating..." : "Create Post"}
    </button>
  );
}
```

### Reading Profile Data

```typescript
import { useProfile } from '@/hooks/useVeilCore';
import { useAccount } from 'wagmi';

function MyProfile() {
  const { address } = useAccount();
  const { data: profile } = useProfile(address);

  if (!profile) return <div>No profile yet</div>;

  const [identityCommitment, createdAt, exists] = profile;

  return (
    <div>
      <p>Identity: {identityCommitment}</p>
      <p>Created: {new Date(Number(createdAt) * 1000).toLocaleString()}</p>
      <p>Active: {exists ? "Yes" : "No"}</p>
    </div>
  );
}
```

---

## Development

### Project Structure

```
veil/
├── src/
│   ├── components/
│   │   ├── layout/
│   │   ├── post/
│   │   ├── wallet/
│   │   └── ui/
│   ├── config/
│   │   ├── contracts.ts
│   │   ├── wagmi.ts
│   │   ├── privy.ts
│   │   └── pinata.ts
│   ├── contexts/
│   │   └── FhevmContext.tsx
│   ├── hooks/
│   │   ├── useFhevm.ts
│   │   ├── useVeilCore.ts
│   │   ├── useVeilCircles.ts
│   │   ├── useVeilContent.ts
│   │   └── useVeilMessaging.ts
│   ├── lib/
│   │   ├── fhevm.ts
│   │   ├── contentStore.ts
│   │   └── utils.ts
│   ├── pages/
│   │   ├── Index.tsx
│   │   ├── Profile.tsx
│   │   ├── Circles.tsx
│   │   ├── Messages.tsx
│   │   ├── Console.tsx
│   │   └── Settings.tsx
│   ├── App.tsx
│   └── main.tsx
├── public/
├── screenshots/
├── .npmrc
├── package.json
├── tsconfig.json
├── tailwind.config.ts
└── vite.config.ts
```

### Available Scripts

```bash
npm run dev
npm run build
npm run preview
npm run lint
```

### Environment Variables

This project uses embedded API keys for demo purposes. For production deployment:

```env
VITE_PRIVY_APP_ID=your_privy_app_id

VITE_PINATA_JWT=your_pinata_jwt
VITE_PINATA_GATEWAY=your_gateway_url
```

---

## Security & Privacy

### fhEVM Integration

Veil uses Zama's Relayer SDK for client-side FHE operations:

```typescript
import { createInstance, initSDK, SepoliaConfig } from "@zama-fhe/relayer-sdk/web";

await initSDK({
  thread: 1,
  tfheParams: "/tfhe_bg.wasm",
  kmsParams: "/kms_lib_bg.wasm"
});

const instance = await createInstance(SepoliaConfig);

const encrypted = instance.createEncryptedInput(contractAddress, userAddress);
encrypted.add64(mySecretValue);
const { handles, inputProof } = await encrypted.encrypt();
```

### Privacy Guarantees

**What's Encrypted:**
- Reputation scores (euint32)
- Connection weights (euint256)
- Voting power (euint32)
- Engagement metrics (euint32)
- Access control decisions (ebool)

**What's Public:**
- Post existence (hash on-chain)
- Transaction senders
- Access attempt counts
- Voting participation (who voted, not how)

**Threat Model:**
- Protects against: Analytics companies, data scrapers, social graph surveillance
- Does NOT protect against: Network-level monitoring, chain analysis of transaction patterns

### Known Limitations

1. **Gas Costs:** FHE operations are 10-100x more expensive than plaintext
2. **Decryption Latency:** KMS-based decryption adds ~2-5 seconds
3. **Browser Compatibility:** Requires WASM support (all modern browsers)
4. **Seed Security:** Identity seeds stored in browser - backup responsibility on users

---

## Performance

### Build Size

```bash
npm run build
```

**Typical Output:**
```
dist/index.html                   1.37 kB │ gzip:   0.57 kB
dist/assets/index-*.css          64.25 kB │ gzip:  11.33 kB
dist/assets/index-*.js        2,705.89 kB │ gzip: 786.13 kB
dist/assets/tfhe_bg.wasm      4,746.90 kB  (fhEVM library)
dist/assets/kms_lib_bg.wasm     656.24 kB  (KMS library)
```

**Notes:**
- Large bundle size due to fhEVM WASM libraries (~5.4 MB)
- Consider lazy-loading WASM for production
- First load: ~6 MB, Cached: ~100 KB

### Gas Costs (Sepolia)

| Operation | Estimated Gas | Cost @ 20 gwei |
|-----------|---------------|----------------|
| Create Profile | ~2,000,000 | ~0.04 ETH |
| Establish Connection | ~800,000 | ~0.016 ETH |
| Create Post | ~1,200,000 | ~0.024 ETH |
| Vote on Proposal | ~600,000 | ~0.012 ETH |
| Send Message | ~400,000 | ~0.008 ETH |

*Note: fhEVM operations are gas-intensive on testnet. Production optimizations pending.*

---

## Contributing

We welcome contributions! Here's how to get started:

### Development Workflow

```bash
git clone https://github.com/YOUR_USERNAME/veil.git
cd veil

npm install

npm run dev
npm run lint

git commit -m "feat: add encrypted reactions to posts"

git push origin feature/your-feature-name
```

### Coding Standards

- **TypeScript:** Strict mode enabled, no `any` types
- **Formatting:** Prettier + ESLint (auto-format on save)
- **Components:** Functional components with hooks
- **Naming:** PascalCase for components, camelCase for functions
- **Commits:** [Conventional Commits](https://www.conventionalcommits.org/)

### Areas to Contribute

**Good First Issues:**
- UI/UX improvements
- Documentation & tutorials
- Test coverage
- Accessibility (ARIA labels, keyboard nav)

**Advanced:**
- fhEVM performance optimizations
- Smart contract gas optimizations
- New privacy features
- Mobile app development

---

## License

This project is licensed under the **MIT License** - see [LICENSE](LICENSE) file for details.

**You are free to:**
- Use commercially
- Modify & distribute
- Use privately
- Fork & remix

**Condition:**
- Include original license & copyright notice

---

## Acknowledgments

**Built With:**
- [Zama](https://zama.ai/)
- [Privy](https://privy.io/)
- [Pinata](https://pinata.cloud/)
- [Shadcn UI](https://ui.shadcn.com/)
- [Wagmi](https://wagmi.sh/)
- [Vite](https://vitejs.dev/)

**Inspiration:**
- [Signal](https://signal.org/)
- [Lens Protocol](https://lens.xyz/)
- [Farcaster](https://farcaster.xyz/)
- [Aztec Network](https://aztec.network/)

---

## Why Veil?

**Not Another:**
- Encrypted chat app (Signal exists)
- Private DeFi protocol (Aztec, Railgun exist)
- Zero-knowledge voting (Snapshot exists)

**First of Its Kind:**
- **Social layer with encrypted decision logic**
- **Reputation system immune to gaming**
- **Access control without explanation**
- **Composable privacy primitives for social apps**

**Veil is infrastructure, not a platform.**

Any DAO, content creator, or social app can integrate Veil contracts to add:
- Privacy-preserving reputation
- Encrypted governance
- Conditional access control
- Ghost social dynamics

---

**Built with fhEVM. Privacy by design. Social without surveillance.**

---

## Try It Now

1. Get Sepolia ETH from [faucet](https://sepoliafaucet.com/)
2. Clone this repo: `git clone https://github.com/ucupucup21/veil.git`
3. Install: `npm install`
4. Run: `npm run dev`
5. Connect wallet and create your Veil identity!

---

**Star this repo if you believe in privacy-first social infrastructure!**
