const printedDate = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeZone: 'UTC',
})

/** The `datetime` values a page shows, each printed as the date it stands for. */
export const visibleDates = (document, page) => {
  const times = [...document.querySelectorAll('time[datetime]')]
  for (const time of times) {
    const printed = time.textContent.trim()
    const expected = printedDate.format(new Date(time.dateTime))
    if (printed !== expected) {
      throw new Error(
        `Prerendered ${page} dates a <time> ${time.dateTime} but shows a reader "${printed}", not "${expected}".`,
      )
    }
  }
  return new Set(times.map((time) => time.dateTime))
}
