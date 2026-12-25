# MovingMate

> **Make your move simple and stress-free**

*(Note: Build/output notes for APK files live in [`apk/README.md`](apk/README.md).)*

---

## 1. App Name
**MovingMate** (`com.example.movingmate`)

---

## 2. Description
**MovingMate** is an offline-first, cross-platform mobile and web application built with **React Native (Expo)** that helps individuals and families plan, organise, and track every step of a home relocation in one place.

Users can create a local account, manage relocation tasks sorted by urgency (`Overdue`, `Due Today`, `Upcoming`, `Completed`), organise packed items by room with unique box labels, track address-change updates and utility transfers with reminder dates, and follow a dedicated Moving Day checklist — all with instant pop-up toast feedback and zero backend dependency.

---

## 3. 5 Features
1. **Local Authentication & Per-User Persistence**
   - Welcome, Login, and Register screens with email/password validation, show/hide password toggle, persistent login sessions via `AsyncStorage`, and separate per-user data storage so each family sees only their own checklist and inventory.
2. **Relocation Timeline, Filters & Full Task CRUD**
   - Create, edit, complete, and delete moving tasks with categories (`Packing`, `Transportation`, `Documentation`, `Utilities`, `Moving Day`), notes, and a native due-date picker (blocking past dates).
   - Tasks are grouped into `Overdue`, `Due Today`, `Upcoming`, and `Completed` sections with colour-coded status accents, `OVERDUE` badges, live filter chips, completion progress tracking, pull-to-refresh, and smooth `LayoutAnimation` transitions.
3. **Room-Wise Packing Inventory & Unique Box Labels**
   - Add packed items with item name, quantity stepper, room (`Kitchen`, `Bedroom`, `Living Room`, `Bathroom`, `Dining Room`, `Office`, `Other`), fragile tag, and unique box labels (`BOX-001`, `BOX-002`, ...) with cross-room conflict validation.
   - Switch between **By Room** and **By Box** views and mark individual items or entire boxes as packed/unpacked.
4. **Address Change & Utilities Tracker with Reminders**
   - Track utility transfer stages (`Not Started` → `Scheduled` → `Completed`) for **Electricity**, **Water**, **Gas**, and **Internet**, and manage address updates with organisations (Postal Service, Bank, Employer/HR, or custom entries) with scheduled reminder dates.
5. **Moving Day Checklist & Action Pop-Up Feedback**
   - Pre-seeded step-by-step Moving Day checklist (loading boxes, checking rooms, switching off utilities, transporting belongings, key handover, meter readings & final inspection), custom step support, progress bar, and reset option.
   - Animated toast notifications confirm every action performed (login, logout, save, edit, complete, delete, pack, reminder set, error warnings, and refresh).

---

## 4. Sequence of Coding
The project was built step by step in the following order:

1. **Design Theme & Tokens** (`src/theme.js`) — Colours (`background`, `card`, `primary`, `text`, `mutedText`, `success`, `warning`, `danger` + tints), `spacing`, `borderRadius`, and `fontSizes`.
2. **Welcome Screen** (`src/screens/WelcomeScreen.js`) — Branding, relocation illustration card, tagline, and Login / Register actions.
3. **Shared UI Components** (`src/components/AppTextInput.js`, `src/components/AppButton.js`) — Reusable keyboard-friendly inputs (with password show/hide and error text) and themed buttons.
4. **Authentication Screens & Validation** (`src/screens/LoginScreen.js`, `src/screens/RegisterScreen.js`, `src/utils/validation.js`) — Live validation (email format, password min 6 chars, matching confirm password, required name).
5. **Navigation Stacks** (`src/navigation/AuthStack.js`, `src/navigation/AppStack.js`, `App.js`) — React Navigation native stack with persistent session gating and loading screen.
6. **Local State & Persistence** (`src/context/AuthContext.js`, `src/context/TasksContext.js`, `src/context/ToastContext.js`) — `AsyncStorage`-backed auth, `useReducer`-driven per-user tasks, error handling, and animated toast notifications.
7. **Date, Status & Timeline Helpers** (`src/utils/dateUtils.js`) — Pure functions: `startOfDay`, `daysLeft`, `isOverdue`, `isDueToday`, `formatDueLabel`, `getStatusColor`, and `groupTasks`.
8. **Core Dashboard & Task Screens** (`src/components/TaskCard.js`, `src/screens/DashboardScreen.js`, `src/screens/AddTaskScreen.js`) — `SectionList` timeline, filter chips, summary progress card, 44×44+ checkboxes, edit/delete confirmations, date picker, pull-to-refresh, and empty state.
9. **Packing, Utilities & Moving Day Modules** (`src/utils/packingUtils.js`, `src/screens/PackingInventoryScreen.js`, `src/screens/AddressUtilitiesScreen.js`, `src/screens/MovingDayScreen.js`) — Room/box inventory, utility transfers, address updates with reminders, and final-day checklist.
10. **Cross-Platform Polish, Bug Fixes & Unit Tests** (`src/utils/confirmAction.js`, `assets/icon.png`, `assets/adaptive-icon.png`, `eas.json`, `jest.config.js`, `src/utils/__tests__/*.test.js`) — Web-safe confirm dialogs, continuous input focus fix in Packing Inventory, generated app icons, and Jest test suites.

---

## 5. Technical Aspects
| Layer | Technology / Details |
|---|---|
| Framework | React Native `0.88.2` + Expo SDK `~58.1.5` (`react` `19.3.0`) |
| Navigation | `@react-navigation/native` (`^7.5.5`), `@react-navigation/native-stack` (`^7.22.0`) |
| Local Storage | `@react-native-async-storage/async-storage` (`2.2.0`) — offline-first, scoped per user ID |
| State Management | React Context API + `useReducer` (`AuthContext`, `TasksContext`, `ToastContext`) |
| Date Selection | `@react-native-community/datetimepicker` (`9.2.1`) |
| Safe Areas & UI | `react-native-safe-area-context` (`~5.11.1`), `react-native-screens` (`~4.31.0`), `LayoutAnimation`, `Animated`, `RefreshControl` |
| Web Support | `react-native-web` (`^0.21.4`) + `react-dom` (`19.3.0`) + cross-platform `confirmAction.js` |
| Testing | Jest (`^30.5.2`) + `babel-jest` (`^30.5.2`) — **2 test suites, 22 tests passing** |
| Build Config | `Source-Code/app.json` + `Source-Code/eas.json` (`preview` profile builds `.apk`) |

### Project Structure
```text
Common-Template/
├── README.md
├── apk/
│   └── README.md
└── Source-Code/
    ├── App.js
    ├── app.json
    ├── eas.json
    ├── index.js
    ├── jest.config.js
    ├── package.json
    ├── assets/
    │   ├── icon.png
    │   └── adaptive-icon.png
    └── src/
        ├── theme.js
        ├── components/
        │   ├── AppButton.js
        │   ├── AppTextInput.js
        │   └── TaskCard.js
        ├── context/
        │   ├── AuthContext.js
        │   ├── TasksContext.js
        │   └── ToastContext.js
        ├── navigation/
        │   ├── AppStack.js
        │   └── AuthStack.js
        ├── screens/
        │   ├── WelcomeScreen.js
        │   ├── LoginScreen.js
        │   ├── RegisterScreen.js
        │   ├── DashboardScreen.js
        │   ├── AddTaskScreen.js
        │   ├── PackingInventoryScreen.js
        │   ├── AddressUtilitiesScreen.js
        │   └── MovingDayScreen.js
        └── utils/
            ├── confirmAction.js
            ├── dateUtils.js
            ├── packingUtils.js
            ├── validation.js
            └── __tests__/
                ├── dateUtils.test.js
                └── packingUtils.test.js
```

### Run & Test Locally
```powershell
cd Source-Code
npm.cmd install
npx.cmd expo start --web --port 8081   # Web preview at http://localhost:8081
npm.cmd test                           # Run Jest unit tests (22 passing)
```

---

## 6. Outcomes
- A working, offline-first **MovingMate** application covering the complete home-relocation lifecycle (planning → packing → utilities & address updates → moving day).
- Clean, reusable component and utility architecture with **zero backend requirement** and isolated per-user data storage.
- Key real-world bugs identified and resolved during review:
  - **Duplicate box labels across rooms** prevented via normalization and conflict validation.
  - **Double-tap duplicate saves** blocked with synchronous `useRef` guards and loading states.
  - **Silent storage failures & stale logout state** fixed with `storageError` surfacing, race-condition request IDs, and explicit `clearTasks()` on logout.
  - **Web confirmation dialogs & packing input focus loss** fixed via `confirmAction.js` and stable header element rendering.
- **22 / 22 Jest unit tests** passing for `dateUtils`, `groupTasks`, and `packingUtils`.
- Verified Android JS bundle export (`expo export --platform android` succeeded cleanly) and live web preview on `http://localhost:8081`.

---

## 7.How It Reaches End Users
MovingMate reaches end users in simple, practical ways:

1. **Android APK Sharing (Direct Install / Google Drive)**
   - Build an installable `.apk` using Expo EAS (`eas.json` is pre-configured with `buildType: "apk"`):
     ```powershell
     cd Source-Code
     npx.cmd eas-cli login
     npx.cmd eas-cli build --platform android --profile preview
     ```
   - Save the generated APK to `apk/movingmate-1.0.0.apk`, upload it to **Google Drive**, and share the link so users can download and install it directly on Android phones.
2. **Expo Go / Quick Mobile Preview**
   - Users and testers can open the app immediately on Android/iOS by scanning the QR code from `npx.cmd expo start`.
3. **Web Browser Access**
   - Runs directly in Chrome/Edge at `http://localhost:8081` during demos or can be deployed as a static web build (`npx.cmd expo export --platform web`) to platforms like Netlify or Vercel.
4. **Future App Store Distribution**
   - Using the `production` profile (`buildType: "app-bundle"`) in `eas.json`, generate an `.aab` file to publish on the **Google Play Store** (and iOS App Store with an Apple Developer account).

*(Note: Once installed, all user data stays safely on the user's device via `AsyncStorage` — no internet connection or server account is required to use MovingMate.)*

---

## 8. Workflow
```mermaid
flowchart TD
    A["App Launch"] --> B{"Saved Session in AsyncStorage?"}
    B -- "Loading" --> L["Loading Screen"]
    B -- "No" --> C["AuthStack: Welcome Screen"]
    C --> D["Login / Register (Validated)"]
    D --> E["Save User Session Locally"]
    B -- "Yes" --> F["AppStack: Dashboard Screen"]
    E --> F
    F --> G["Timeline Sections & Filter Chips"]
    G --> H["Add / Edit / Complete / Delete Tasks"]
    F --> I["Packing Inventory (By Room / By Box)"]
    F --> J["Address Change & Utilities + Reminders"]
    F --> K["Moving Day Checklist"]
    H --> T["AsyncStorage Sync + Toast Pop-Up"]
    I --> T
    J --> T
    K --> T
    F --> O["Logout (Confirmation)"]
    O --> P["Clear In-Memory State & Session"]
    P --> C
```

---

## 9. Feature Enhancement
Planned improvements for future versions:
- **Cloud Sync & Family Sharing**: Optional Firebase/Supabase backend so multiple family members can collaborate on the same move in real time across devices.
- **Push Notifications**: Local scheduled notifications via `expo-notifications` for upcoming due tasks, overdue warnings, and utility transfer reminders.
- **QR Code Box Labels & Photo Inventory**: Attach photos of box contents and generate printable QR labels to scan when unpacking.
- **Moving Budget & Expense Tracker**: Log mover quotes, deposits, packing supplies, and truck rental costs with a visual budget summary.
- **Dark Mode & Multi-Language Support**: Full Material/adaptive dark theme toggle plus localisation (including Tamil and Hindi).
- **Secure Password Hashing / Auth Upgrade**: Replace local demo credentials with secure hashing or proper OAuth/backend authentication for production releases.
- **PDF / Shareable Moving Report**: Export the full task checklist, room inventory, and box labels as a printable PDF summary.
