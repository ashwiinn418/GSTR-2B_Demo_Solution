/** All copy and sample data for the client app concept. Nothing here is built. */
export const futureScope = {
  tag: "Concept · not built yet",
  headline: "Next: bills that arrive before the deadline.",
  paragraph:
    "Before any matching starts, CA firms spend days chasing clients for bills that arrive as WhatsApp photos, Excel sheets and Tally exports. A simple phone app would let clients send every bill straight into their CA's workspace, already read and checked.",
  tabsLabel: "Client app screens",

  phone: {
    time: "10:30",
    client: "Om Sai Hardware",
    filingWith: "Filing with Mehta & Associates",
  },

  /** In order. `label` describes the picture for screen readers. */
  screens: [
    {
      id: "capture",
      caption: "Snap a bill, the details are read for you",
      label:
        "Concept screen: a photographed bill from Sharma Steel Traders. The supplier, GSTIN, invoice number, date and total have been read from it, above a Send to CA button.",
    },
    {
      id: "check",
      caption: "Fix anything the app wasn't sure about",
      label:
        "Concept screen: the details read from the bill. The app was not sure whether the date is 4 November or 11 April. 4 Nov is chosen and the date is confirmed.",
    },
    {
      id: "month",
      caption: "See what your CA still needs this month",
      label:
        "Concept screen: November bills, 21 of 24 sent. Three bills are still needed: Kaveri Packaging, Bluepeak Electricals and the office rent. They are due by 8 December.",
    },
    {
      id: "sent",
      caption: "Every bill lands in the CA's review queue",
      label:
        "Concept screen: invoice INV/24/118 for ₹1,18,000 was sent to Mehta & Associates, added to Needs review, and matched with GSTR-2B on 14 December.",
    },
  ],

  capture: {
    reading: "Reading bill…",
    fields: [
      { label: "Supplier", value: "Sharma Steel Traders" },
      { label: "GSTIN", value: "27AABCS1234F1Z5" },
      { label: "Invoice", value: "INV/24/118 · 04 Nov 2026" },
      { label: "Total", value: "₹1,18,000 (₹18,000 GST)" },
    ],
    button: "Send to CA",
    /** Printed on the drawn bill. */
    bill: {
      supplier: "Sharma Steel Traders",
      gstin: "GSTIN 27AABCS1234F1Z5",
      invoiceNo: "INV/24/118",
      date: "04/11/2026",
      total: "₹1,18,000",
    },
  },

  check: {
    title: "Check the details",
    before: [
      { label: "Supplier", value: "Sharma Steel Traders" },
      { label: "GSTIN", value: "27AABCS1234F1Z5" },
      { label: "Invoice", value: "INV/24/118" },
    ],
    unsure: {
      label: "Date",
      question: "04/11 or 11/04?",
      status: "Not sure — please check",
      confirmed: "Confirmed",
      chosen: "4 Nov",
      other: "11 Apr",
    },
    after: [{ label: "Total", value: "₹1,18,000 (₹18,000 GST)" }],
  },

  month: {
    title: "November bills",
    sent: 21,
    total: 24,
    progress: "21 of 24 sent",
    listTitle: "Your CA is waiting for",
    waiting: [
      {
        bill: "Kaveri Packaging · KP/55 · ₹9,000 GST",
        why: "Supplier says this was billed to you",
      },
      { bill: "Bluepeak Electricals · 2231", why: "Missing from your bills" },
      { bill: "Office rent · Nov", why: "Monthly bill" },
    ],
    note: "Due to your CA by 8 Dec, so returns are filed on time.",
  },

  sent: {
    title: "Sent to Mehta & Associates",
    bill: "INV/24/118 · ₹1,18,000",
    queueTitle: "In your CA's queue",
    queue: "Added to Needs review → matched with GSTR-2B on 14 Dec",
  },
};
