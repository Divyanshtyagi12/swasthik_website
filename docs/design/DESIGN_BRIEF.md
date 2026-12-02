# Swasthik design brief

For designing the Swasthik Android and iOS apps (React Native) and website, with Claude, Figma Make or any other design tool. It describes what the app does today, so designs match the product.

How to use it:
1. Paste **section 1** (the master prompt), followed by **sections 2 and 3**.
2. Then work through the prompts in **section 4**, one flow per message.
3. Bring the results into Figma as described in **section 5**.

Keep this file up to date when features change.

---

## 1. Master prompt

> You are a senior product designer for mobile health apps in India. Using the brief below, design the UI for **Swasthik**: an Android and iOS app built in React Native, plus a responsive website. First give me the information architecture and navigation, then a screen inventory, then the key user flows. Then produce low-fidelity wireframes **one flow at a time**, each screen as a 390×844 mobile frame. Use only the features in the brief, and mark anything you invent as "suggestion". For every screen, include its loading, empty and error states. Ask me questions before you start if anything is unclear.

## 2. Product brief

### What Swasthik is
- A marketplace for booking diagnostic tests in India, launching in Meerut and Ghaziabad.
- Customers find verified diagnostic centres near them, compare test prices, book a time slot and get their reports in the app.
- Centres apply, get verified by the Swasthik team, list their tests and manage bookings.

### Users and where they use Swasthik

| User | Platform | Main jobs |
|---|---|---|
| Customer | Mobile app and website | Find a nearby centre, book a test, track the booking, see reports and invoices |
| Centre owner | Mobile app (partner mode) and website | Apply and get verified, manage tests and prices, confirm bookings, upload reports |
| Swasthik admin | Website only | Approve or reject centres, manage users, see all bookings |

### Customer screens
Bottom tabs: **Home · Bookings · Records · Profile**

1. **Login.** "Continue with Google", or a phone number with a 6-digit OTP. New users are asked for their name.
2. **Home.**
   - A **search bar** at the top: "Search tests or centres".
     - **What it searches:** test names and categories, plus centre names, areas, cities and PIN codes. Common short names work too: CBC, TSH, LFT, KFT, HbA1c.
     - **As you type:** the list narrows to matching tests and centres, still nearest first. A centre whose name or area matches shows all its tests; otherwise only the matching tests show. A line above the results reads "4 tests at 3 centres for "sugar"".
     - **Clearing:** a clear (×) button empties the search.
     - **Empty search:** "Popular tests" chips, the tests offered by the most centres, fill in the search with one tap.
     - **No results:** "No tests or centres match", a spelling hint, and "Show all centres".
     - **Heading:** reads "Results for "sugar"" while searching.
   - A location bar: "Use my location", "Update my location", or "Stop using my location".
   - Centre cards sorted nearest first. Each card shows the name, a distance badge such as "2.4 km away", the address, a Directions link (opens maps), and its tests with price, discount and duration, each with "Book now".
   - A note that distances are in a straight line, so the trip by road may be longer.
   - Without location: all centres are shown, unsorted, without distances.
3. **Test at a centre.** Test details, centre details, price, and "Book now".
4. **Book.** Choose a date and a time slot, then review and confirm.
5. **Booking requested.** Says the request has been sent and the centre will confirm it. The customer gets a "Booking received" email.
6. **My Bookings.**
   - Upcoming and Past lists.
   - Statuses: Awaiting confirmation, Confirmed, Completed, and Cancelled. When the centre cancelled, show "Cancelled by the centre: reason".
   - Customers can cancel a booking that hasn't started yet, after a confirmation prompt.
7. **Health Records**, with tabs for **Reports · Prescriptions · Invoices**.
   - **Summary:** number of reports, number marked "Needs attention", date of the last test.
   - **Report card:** test name, date, lab, "From your Swasthik booking" or "Added by you", Download and View report buttons, and the lab's summary meter.
   - **Summary meter:** Normal, Borderline or Needs attention, shown as 1–3 bars plus the word. It is the lab's own summary, not Swasthik's.
   - **Organisation:** records are grouped by year and can be searched by test or lab. "+ Add report" and "+ Add prescription" open an upload form: title, date, lab or doctor, notes, and a PDF, JPG or PNG file up to 5 MB.
   - **Deleting:** customers can delete records they added, but not reports from a centre.
   - **Invoice screen:** invoice number (like SW-20261123-6594FE), provider, billed to, line item, discount, total, and "Payment: At the centre", with a print or share option.
   - **Footer note:** "Please discuss your results with a doctor. Only you and the centre that did the test can see your records."
8. **Profile.** Name (editable), phone, email, member since, "List your centre" (or "Manage my centre" for approved owners), "Admin panel" (admins only), and Logout.

### Centre owner screens
Bottom tabs: **Dashboard · Bookings · Tests · Shop**. Availability is reached from Shop or Dashboard.

1. **Register.** Five steps: create account, centre details, upload documents, add tests, submit for review.
2. **Dashboard.**
   - Status banner: Draft, Pending, Under review, Approved, Changes required (with the reviewer's note) or Suspended.
   - Stats: bookings to confirm, tests available, documents uploaded, home collection.
   - Submit checklist: centre details, map location, at least one document, at least one test.
3. **Bookings.**
   - Sections: Waiting for you to confirm, Upcoming confirmed, Time passed: mark completed, and Past and cancelled.
   - Each booking shows the customer's name with call and email links, the test, date, time and amount.
   - Actions: Confirm, Cancel (a reason is required and shown to the customer), Mark completed.
   - Completed bookings have a report upload: result summary, file, and an optional note for the customer. After upload it shows "Report shared with the customer", with View and Replace.
4. **Tests.** Add tests from the Swasthik catalogue with price, minutes and discount %. Owners can mark a test available or unavailable, and changes on a live centre go live straight away.
5. **Shop.**
   - Centre details: business type, name, owner, contact, email, address, registration number, licence number, accreditation, home collection.
   - Map location: "Use my current location" or paste coordinates, with a "Check on Google Maps" link.
   - Verification documents: upload, view and delete.
   - Everything is locked after submitting.
6. **Availability.** Coming soon: working days, hours, breaks, slot length and holidays.

### Admin (website only)
- Dashboard stats.
- Shop applications, with status tabs and a review page showing details, documents, tests, map location, and the actions approve, request changes (note required), suspend and reinstate.
- Users, with search, role filter and block or unblock.
- A list of all bookings.

## 3. Design direction
- **Tone:** trustworthy, calm and clinical, but warm. Customers may be anxious about their results.
- **Accessibility:**
  - Tap targets of at least 44 pt, and WCAG AA contrast.
  - Never rely on colour alone: statuses and risk levels always show a word.
- **Indian context:**
  - Prices in ₹, written like ₹1,250.
  - Dates written like "24 Nov 2026". Times in 12-hour format, like "9:00 AM".
  - Phone numbers starting +91.
  - Labels that still fit when translated into Hindi later (allow about 30% longer text).
- **Status colours** (keep them consistent everywhere):

  | Colour | Meaning |
  |---|---|
  | Yellow | Pending or awaiting confirmation |
  | Green | Confirmed or approved |
  | Grey | Completed or draft |
  | Red | Cancelled or rejected |
  | Orange | Suspended |
  | Blue | Under review |

- **Components to define:**
  - Buttons: primary, secondary and destructive.
  - Status chip, centre card, test row, booking card, record card, risk meter, stat tile.
  - Search bar (with clear button), suggestion chips, tabs, bottom navigation, form fields, date picker, time slot grid, file upload, empty state, toast, confirm dialog.
- **Platforms:** follow iOS and Android conventions where they differ, such as the back button and bottom sheets.
- **Website:** reuse the same components. Bottom tabs become a top navigation bar, and the centre owner and admin areas use a sidebar.

## 4. Follow-up prompts, in order

| Step | Prompt |
|---|---|
| 1 | "Give me the information architecture and a navigation map for the customer app and the partner app." |
| 2 | "List every screen with its purpose, main actions and states (loading, empty, error)." |
| 3 | "Wireframe the booking flow: Home (with search) → Test at a centre → Book → Booking requested → My Bookings. Show the search bar's empty, typing, results and no-results states." |
| 4 | "Wireframe Health Records: the three tabs, a report card, the add report form, and the invoice." |
| 5 | "Wireframe the partner Bookings screen, including the confirm, cancel and report upload states." |
| 6 | "Wireframe partner onboarding: Register, Dashboard with each status banner, Shop and Tests." |
| 7 | "Propose a design system: colours, type scale, 8-pt spacing, and every component from section 3 with its variants." |
| 8 | "Turn the approved wireframes into high-fidelity screens using that design system." |

Tips for getting good results:
- Do **one flow per message**.
- Attach reference screenshots and say what you like about each one.
- Give exact feedback, such as "make the distance badge more prominent", rather than "make it better".

## 5. Getting it into Figma
- **HTML wireframes from Claude:** open them in a browser, then import the page with the **html.to.design** Figma plugin, which turns it into editable layers. Turn repeated parts into Figma components.
- **Figma Make:** Figma's own AI can generate screens from a prompt. Paste sections 1–3 into it.
- **Handing off to React Native:** build the design system as a Figma library with variables for colour, spacing and radius. Name the variables so they map one-to-one to your React Native theme file, for example `color.status.pending` and `space.4`.
