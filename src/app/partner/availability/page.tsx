import Section, { PageHeading } from "@/components/partner/Section";

const PLANNED = [
  "Working days",
  "Opening and closing time",
  "Break time",
  "Appointment slot length",
  "Holidays and closed dates",
  "Home sample collection hours",
];

export default function PartnerAvailabilityPage() {
  return (
    <>
      <PageHeading
        title="Availability"
        description="Manage when customers can book appointments at your centre."
      />

      <Section title="Coming soon">
        <p className="text-sm text-gray-700">
          You&apos;ll soon be able to set your own booking slots here. Until
          then, customers can choose from Swasthik&apos;s standard time slots,
          9:00 AM to 5:00 PM.
        </p>

        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {PLANNED.map((item) => (
            <li
              key={item}
              className="rounded border border-dashed px-3 py-2 text-sm text-gray-500"
            >
              {item}
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
