/** Return the roster date for the current shift, which rolls over at 03:00 local time. */
export const getShiftDateKey = (value = new Date()) => {
  const date = new Date(value);
  if (date.getHours() < 3) date.setDate(date.getDate() - 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};
