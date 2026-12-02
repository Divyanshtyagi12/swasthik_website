// Appointment dates are stored as midnight UTC and start times are the shop's
// local time in India, so both are combined with the India offset. Shared by
// the browser and the server so they agree whatever timezone they run in.
export function hasAppointmentStarted(
  appointmentDate: Date | string,
  startTime: string
) {
  const date = new Date(appointmentDate).toISOString().slice(0, 10);

  return new Date(`${date}T${startTime}:00+05:30`).getTime() <= Date.now();
}
