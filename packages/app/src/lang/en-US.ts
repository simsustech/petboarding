import type { Language } from './index.js'

const lang: Language = {
  isoName: 'en-US',
  edit: 'Edit',
  cancel: 'Cancel',
  close: 'Close',
  undo: 'Undo',
  serverError: 'Something went wrong...',
  search: 'Search...',
  open: 'Open',
  goTo: 'Go to',
  administrator: 'Administrator',
  employee: 'Employee',
  dayOverview: 'Day overview',
  customers: 'Customers',
  customersPage: {
    title: 'Customers'
  },
  labels: 'Labels',
  tbd: 'TBD',
  pricesSubjectToChange: 'Prices subject to change.',
  welcome: 'Welcome',
  privacyPolicy: 'Privacy policy',
  404: 'Oops, this page is not available...',
  goHome: 'Go to home page',
  updateAvailable: 'An update is available.',
  refresh: 'Refresh',
  boarding: 'Boarding',
  update: 'Update',
  page: 'Page',
  print: 'Print',
  next: 'Next',
  previous: 'Previous',
  more: 'More',
  yes: 'Yes',
  no: 'No',
  today: 'Today',
  delete: 'Delete',
  documentation: 'Documentation',
  add: 'Add',
  darkMode: 'Dark mode',
  moreOptions: 'More options',
  language: 'Language',
  termsAndConditions: 'Terms and conditions',
  redirecting: 'Redirecting',
  redirectFailed: 'We could not complete the sign-in.',
  announce: {
    saved: 'Saved',
    created: 'Created',
    deleted: 'Deleted',
    cancelled: 'Cancelled',
    results: (count: number) => `${count} results`,
    discardTitle: 'Discard changes?',
    discardBody: 'This form has unsaved changes. Closing it loses them.',
    discard: 'Discard',
    keepEditing: 'Keep editing'
  },
  account: {
    pets: 'Pets',
    bookings: 'Bookings',
    title: 'Account',
    fields: {
      email: 'Email',
      verified: 'Verified',
      roles: 'Roles',
      name: 'Name'
    },
    roles: {
      administrator: 'Administrator',
      employee: 'Employee',
      intern: 'Intern',
      manager: 'Manager'
    },
    messages: {
      addRole: 'Add role',
      removeRole: 'Remove role',
      changeEmailAddress: 'Change email address',
      changePassword: 'Change password',
      signIn: 'Sign-in',
      signInIntro:
        'Your email address and password belong to this sign-in, not to your boarding.',
      boarding: 'Your boarding',
      boardingIntro:
        'The details of you, your pets, your bookings and your daycare dates.',
      openBoarding: 'Open my account',
      signOut: 'Sign out'
    },
    // The customer's own landing (`/account`): four bands that answer "where do I stand" instead of
    // a list of the same five links the rail already carries.
    overview: {
      details: 'Your details',
      detailsEmpty: 'We do not have your details yet.',
      addDetails: 'Add your details',
      editDetails: 'Edit details',
      pets: 'Your pets',
      petsEmpty: 'You have not told us about a pet yet.',
      addPet: 'Add a pet',
      managePets: 'Manage pets',
      nextStay: 'Next stay',
      noStay: 'Nothing booked yet.',
      bookStay: 'Book a stay',
      allBookings: 'All bookings',
      daycare: 'Daycare',
      nextDaycare: 'Next daycare date',
      noDaycare: 'No daycare dates booked.',
      manageDaycare: 'Manage daycare',
      contactPeople: 'Contact people',
      contactPeopleEmpty: 'We have nobody to call in an emergency.',
      manageContactPeople: 'Manage contact people',
      staysFrom: 'from',
      staysUntil: 'until',
      waitingForApproval: 'Waiting for approval',
      addDaycare: 'Add daycare dates',
      telephone: 'Telephone'
    }
  },
  agenda: {
    title: 'Agenda',
    day: 'Day',
    week: 'Week',
    empty: 'No bookings or daycare this week.',
    emptyDay: 'No bookings or daycare on this day.',
    swipeHint: 'Swipe to see the rest of the week.',
    legend: 'Legend',
    stay: 'Stay'
  },
  availability: {
    selectDates: 'Select arrival and departure',
    title: 'Availability',
    messages: {
      doesNotApplyToApprovedBookings:
        'This does not apply to bookings which are already approved!',
      addBooking: 'You can add a booking in your account.'
    }
  },
  configuration: {
    title: 'Configuration',
    loading: 'Loading configuration',
    errorLoading: 'An error has occured while loading the configuration.',
    periods: 'Periods',
    emailTemplates: 'Email templates',
    openingTimes: 'Opening times',
    integrations: 'Integrations',
    documents: 'Documents'
  },
  customer: {
    title: 'Customer details',
    addTitle: 'Add customer',
    customer: 'Customer',
    fields: {
      gender: 'Gender',
      firstName: 'First name',
      lastName: 'Last name',
      postalCode: 'Postal code',
      address: 'Address',
      city: 'City',
      telephoneNumber: 'Telephone number',
      veterinarian: 'Veterinarian',
      comments: 'Comments'
    },
    validations: {
      fieldRequired: 'Field is required'
    },
    messages: {
      addressAdminOnly: 'Address and city are administrator-only.',
      selectCustomer: 'Select a customer first.'
    }
  },
  contactPerson: {
    title: 'Contact people',
    addTitle: 'Add contact person',
    fields: {
      firstName: 'First name',
      lastName: 'Last name',
      telephoneNumber: 'Telephone number'
    },
    validations: {
      fieldRequired: 'Field is required'
    },
    messages: {
      addCustomerDetails: 'Please enter your customer details first.',
      edit: 'Edit contact person',
      delete: 'Delete contact person',
      deleteConfirm: (name) =>
        `Delete {0}? This cannot be undone.`.replace('{0}', name)
    }
  },
  pet: {
    editTitle: 'Edit pet',
    addTitle: 'Add pet',
    title: 'Pets',
    fields: {
      species: 'Species',
      name: 'Name',
      gender: 'Gender',
      breed: 'Breed',
      sterilized: 'Sterilized',
      category: 'Category',
      chemicalSterilizationDate: 'Chemical sterilization date',
      chipNumber: 'Chip number',
      birthDate: 'Birth date',
      color: 'Color',
      medicines: 'Medicines',
      food: 'Food',
      weight: 'Weight',
      deceased: 'Deceased',
      particularities: 'Particularities',
      comments: 'Comments',
      insured: 'Pet insurance'
    },
    species: {
      dog: 'Dog',
      cat: 'Cat'
    },
    genders: {
      male: 'Male',
      female: 'Female',
      other: 'Other'
    },
    vaccination: {
      title: 'Vaccinations',
      expirationDate: 'Expiration Date',
      expired: 'Expired',
      missingVaccinations: 'Missing vaccinations',
      dog: {
        smallCocktail: 'Small cocktail',
        largeCocktail: 'Large cocktail',
        cocktail: 'Cocktail'
      },
      types: {
        kennelcough: 'Kennelcough',
        parvo: 'Parvo',
        hepatitis: 'Hepatitis',
        distemper: 'Distemper',
        leptospirosis: 'Leptospirosis',
        rabies: 'Rabies',
        panleukopenia: 'Feline Panleukopenia',
        rhinotracheitis: 'Feline Rhinotracheitis',
        caliciviruses: 'Feline Calicivirus',
        leukemia: 'Feline Leukemia'
      }
    },
    validations: {
      fieldRequired: 'Field is required'
    },
    messages: {
      medicinesGiven: 'Medicines given',
      medicinesNone: 'No medicines',
      addCustomerDetails: 'Please enter your customer details first.',
      addContactPeople: 'Please add a contact person first.',
      chemicalSterilizationDate:
        'If your pet has been chemically sterilized, please enter the date at which this has happened.',
      noCategoryAssigned: 'No category has been assigned yet.',
      isChemicallySterilized: 'Pet is chemically sterilized.',
      showVaccinations: 'Show vaccinations',
      vaccinationsMissing:
        'Pet does not have every vaccination required for its species. Contact your veterinarian and do not forget to bring the passport of your pet.',
      delete:
        'Are you sure you want to delete the following pet? Type the name of the pet in the box below to confirm.',
      foodMoreThanTwoTimesADay: 'More than two meals a day.',
      hasMedication: 'Has medication'
    },
    labels: {
      open: 'Open pet.'
    },
    food: {
      fields: {
        timesADay: 'Times a day',
        amount: 'Amount',
        amountUnit: 'Unit',
        kind: 'Kind'
      },
      unit: {
        gram: 'gr.',
        pieces: 'pcs'
      }
    },
    relations: {
      relations: 'Relations with other pets'
    },
    alerts: {
      title: 'Alerts',
      condition: 'Condition',
      startDate: 'Start date',
      endDate: 'End date',
      addAlert: 'Add alert',
      inHeat: 'In heat',
      needsRest: 'Needs rest',
      aggressive: 'Aggressive',
      diabetic: 'Diabetic',
      since: 'Since',
      until: 'Until',
      ongoing: 'Ongoing',
      editAlert: 'Edit alert',
      deleteAlert: 'Delete alert',
      endBeforeStart: 'The end date cannot be before the start date'
    }
  },
  booking: {
    title: 'Bookings',
    addTitle: 'Take a booking',
    booking: 'Booking',
    from: 'from',
    until: 'until',
    days: 'days',
    history: 'History',
    arrivals: 'Arrivals',
    departures: 'Departures',
    labels: {
      addBooking: 'Add booking'
    },
    costs: {
      title: 'Costs',
      name: 'Name',
      price: 'Price',
      quantity: 'Quantity',
      discount: 'Discount',
      total: 'Total',
      subtotal: 'Subtotal',
      vat: 'VAT',
      downPayment: 'Down payment required',
      paid: 'Paid so far'
    },
    status: {
      pending: 'Pending',
      approved: 'Approved',
      canceled: 'Canceled',
      canceledoutsideperiod: 'Canceled outside cancelation period.',
      rejected: 'Rejected',
      standby: 'Reserve list',
      awaitingdownpayment: 'Awaiting down payment'
    },
    fields: {
      startDate: 'Start date',
      endDate: 'End date',
      startTime: 'Start time',
      endTime: 'End time',
      pets: 'Pets',
      comments: 'Comments',
      orderId: 'Order',
      status: 'Status',
      services: 'Services'
    },
    messages: {
      addPets: 'Please add one or more pets first.',
      termsAndConditions: 'I agree to the terms and conditions.',
      viewTermsAndConditions: 'Click here to view the terms and conditions.',
      cancelationReason:
        'Please provide the reason for cancelling the booking.',
      openCustomer: 'Open customer details',
      openBooking: 'Open booking',
      openPets: 'Open pets',
      isDoubleBooked: 'This booking overlaps with another booking or daycare.',
      cancelDoubleBookings:
        'Avoid unnecessary costs and cancel overlapping dates.',
      settleCancelation:
        'Are you sure you want to settle the cancelation of the following booking?',
      bookingModified: 'Booking has been modified.',
      changeDaycareToBooking:
        'If you wish to change a daycare appointment to an overnight stay, cancel the daycare appointment first and then place a booking.',
      editBooking:
        'Click on a booking to expand it and to edit or cancel the dates.',
      upcomingBookings: 'Upcoming bookings',
      inHouse: 'In house now',
      endedBookings: 'Ended',
      cancelledBookings: 'Canceled',
      otherBookings: 'Other bookings',
      noUpcomingBookings: 'No upcoming bookings.',
      overlapsWithUnavailablePeriod:
        'Booking possibly overlaps with a busy period. Please check your confirmation email.',
      openInvoice: 'Open bill or invoice.',
      invoicePaid: 'Paid in full',
      invoiceOpen: (amount) => `${amount} still due`,
      invoiceRefund: (amount) => `${amount} to refund`,
      invoiceSynchronized: 'Costs of bill or invoice have been synchronized.',
      submitted:
        'Your booking has been submitted. You will receive an confirmation by email. If a down payment is required, please follow the instructions in the email.',
      skipDownPayment: 'Skip down payment',
      unpaidBookings: (days) => `Unpaid bookings of last ${days} days.`,
      approvedAfterDownPayment:
        'If a down payment is required I will make sure to pay by following the instructions in the confirmation email.'
    },
    helpers: {
      status: {
        pending: 'Booking is waiting for approval.',
        approved: 'Booking has been approved.',
        canceled: 'Booking has been canceled.',
        canceledoutsideperiod:
          'Booking has been canceled outside cancelation period.',
        rejected: 'Booking has been rejected.',
        standby: 'Your booking is placed on the reserve list.',
        awaitingdownpayment: 'Awaiting the down payment'
      }
    },
    replies: {
      approve: 'Approve booking',
      reject: 'Reject booking',
      standby: 'Place booking on reserve list',
      reply: 'Reply to booking',
      cancel: 'Cancel booking',
      settleCancelation: 'Settle cancelation'
    },
    validations: {
      fieldRequired: 'Field is required',
      termsAndConditions: 'You need to acccept the terms and conditions.',
      approvedAfterDownPayment: 'You need to accept.'
    }
  },
  bookings: {
    title: 'Bookings boarding'
  },
  service: {
    title: 'Services',
    fields: {
      name: 'Name',
      description: 'Description',
      type: 'Type',
      listPrice: 'Price',
      price: 'Price',
      comments: 'Comments',
      hidden: 'Hidden',
      disabled: 'Disabled'
    },
    type: {
      appointment: 'Appointment',
      surcharge: 'Surcharge'
    },
    helpers: {
      priceHint:
        'Leave the price at 0 to determine the exact price upon usage.',
      hiddenHint: 'Hide the service for customers.'
    },
    messages: {
      verifyDeletion: 'Are you sure you want to delete the following service?'
    }
  },
  daycare: {
    title: 'Daycare',
    daycare: 'Daycare',
    calendar: 'Calendar',
    fields: {
      status: 'Status'
    },
    labels: {
      addDaycare: 'Add daycare',
      selectedDates: 'Selected days',
      upcomingDates: 'Upcoming dates'
    },
    messages: {
      addPets: 'Please add one or more pets first.',
      cancelSelected: 'Cancel selected dates',
      verifyCancelation: 'Are you sure you want to cancel the following dates?',
      verifyApproval: 'Are you sure you want to approve the following dates?',
      verifyRejection: 'Are you sure you want to reject the following dates?',
      verifyStandby:
        'Are you sure you want to place the following dates on the reserve list?',
      submitted:
        'The dates have been submitted. Check the status on this page, you will not receive an email.',
      openPets: 'Open pets',
      selectDaysHint:
        'Click a day to select it. Use the month buttons to move to another month.',
      selectDateForDaycare: 'Add this date to the daycare request.',
      selectPlusToAdd: 'Select the plus button to add dates.',
      datesInMonth: (n: number) => (n === 1 ? '1 date' : `${n} dates`),
      noUpcomingDates: 'No upcoming daycare dates.',
      cancelDate: 'Cancel this date',
      clickDateToSelect: 'Click a date to select it.',
      selectPetToStart: 'Select a pet above to start picking dates.',
      selectedDatesCount: (n: number) =>
        n === 1 ? '1 date selected' : `${n} dates selected`,
      datesAdded: 'Daycare dates added',
      datesAddedSummary: (n: number, pets: string) =>
        n === 1
          ? `1 daycare date was added for ${pets}.`
          : `${n} daycare dates were added for ${pets}.`,
      datesSelected: 'dates selected'
    },
    replies: {
      approve: 'Approve dates',
      reject: 'Reject dates',
      standby: 'Dates on reserve list'
    },
    status: {
      pending: 'Pending',
      approved: 'Approved',
      canceled: 'Canceled',
      rejected: 'Rejected',
      standby: 'Reserve list'
    }
  },
  occupancy: {
    title: 'Occupancy',
    labels: {
      date: 'Date'
    },
    byBuilding: (date: string) => `By building on ${date}`,
    unassigned: 'Unassigned kennel',
    nobody: 'Nobody stays here that day.'
  },
  openingTime: {
    fields: {
      name: 'Name',
      startDayCounted: 'Start day counted',
      endDayCounted: 'End day counted',
      daysOfWeek: 'Days of the week',
      unavailableHolidays: 'Unavailable holidays',
      startTime: 'Start time',
      endTime: 'End time',
      disabled: 'Disabled',
      type: 'Type'
    },
    type: {
      all: 'All',
      arrival: 'Arrival',
      departure: 'Departure'
    },
    helpers: {
      dayCountedHint: 'Factor with which the price per day is multiplied.',
      daysCountedMessage:
        'The number of days charged for a booking are all calendar days between start- and end date plus the counted start- and end day. If you wish to only charge for nights, set only the start day counted to 1.'
    },
    messages: {
      verifyDeletion:
        'Are you sure you want to delete the following opening time?',
      noOpeningTimesOnSelectedDate: 'No opening times on selected date.'
    }
  },
  period: {
    title: 'Periods',
    fields: {
      startDate: 'Start date',
      endDate: 'End date',
      type: 'Type',
      comments: 'Comments',
      minimumRatingForException: 'Minimum rating for exception'
    },
    type: {
      unavailableforall: 'No longer available.',
      unavailableforbookings: 'No longer available for bookings.',
      unavailablefordaycare: 'No longer available for daycare.'
    },
    messages: {
      verifyDeletion: 'Are you sure you want to delete the following period?'
    }
  },
  vacation: {
    title: 'Vacations',
    fields: {
      name: 'Name',
      startDate: 'Start date',
      endDate: 'End date',
      surchargePerDay: 'Surcharge per day'
    },
    messages: {
      verifyDeletion: 'Are you sure you want to delete the following vacation?'
    }
  },
  announcement: {
    title: 'Announcements',
    fields: {
      title: 'Title',
      message: 'Message',
      type: 'Type',
      expirationDate: 'Expiration date'
    },
    type: {
      general: 'General',
      important: 'Important',
      priority: 'Priority',
      urgent: 'Urgent'
    },
    messages: {
      verifyDeletion:
        'Are you sure you want to delete the following announcement?',
      none: 'No announcements right now.'
    }
  },
  category: {
    title: 'Categories',
    fields: {
      species: 'Species',
      order: 'Order',
      name: 'Name',
      price: 'Price',
      productId: 'Product ID'
    },
    helpers: {
      productIdHint: 'The product ID in your e-commerce application.',
      orderHint: 'The order of the item in the categories list.'
    },
    messages: {
      verifyDeletion: 'Are you sure you want to delete the following category?'
    }
  },
  categoryPrice: {
    fields: {
      date: 'Date',
      listPrice: 'Price',
      expirationDate: 'Expiration date'
    },
    labels: {
      addPrice: 'Add price'
    },
    messages: {
      verifyDeletion:
        'Are you sure you want to delete the following category price?'
    }
  },
  information: {
    title: 'Information',
    messages: {
      termsAndConditions:
        'Make sure you have read and understand the terms and conditions.',
      openingTimes:
        'Please arrive at the time as is shown in your booking. If you are unable to make it, let us know in time.',
      petHealth:
        'Make sure your pet is in good health, dewormed and treated for fleas and has every vaccination required for its species.',
      vaccinations: `Do not forget to bring proof of vaccination (the pet's passport)!`,
      missingVaccinations:
        'Our data shows that your pet(s) does not have every vaccination required for its species, or that they will expire soon. We would kindly ask you to check this and make sure it is in order before the next booking.'
    }
  },
  daycareSubscription: {
    title: 'Daycare subscriptions',
    fields: {
      description: 'Description',
      numberOfDays: 'Number of days',
      validityPeriod: 'Validity period',
      listPrice: 'Price'
    },
    labels: {
      year: 'Year',
      years: 'Years',
      month: 'Month',
      months: 'Months',

      day: 'Day',
      days: 'Days'
    },
    messages: {
      verifyDeletion:
        'Are you sure you want to delete the following daycare subscription?',
      addDaycareSubscriptionNotification:
        'If you add daycare subscriptions, customers will need to purchase a subscription before they can add new daycare dates.',
      noActiveSubscriptions:
        'You do not have any active daycare subscriptions at the moment.'
    }
  },
  customerDaycareSubscription: {
    title: 'Daycare subscriptions',
    fields: {
      effectiveDate: 'Effective date',
      validityPeriod: 'Validity period'
    },
    labels: {
      overview: 'Overview',
      purchase: 'Purchase',
      purchaseSubscription: 'Purchase subscription',
      checkout: 'Checkout',
      showAll: 'Show all',
      edit: 'Edit',
      expired: 'Expired'
    },
    helpers: {
      status: {
        paid: 'Paid — these days are covered by this subscription.',
        open: 'Payment outstanding — this subscription is not usable yet.',
        canceled: 'Canceled — this subscription no longer covers any days.'
      }
    },
    messages: {
      daycareSubscriptionRequired:
        'You need to purchase a daycare subscription before you can add daycare dates.',
      remainingDays: 'Remaining days',
      noRemainingDays:
        'You have used all days. Submit the selected dates and then purchase a new daycare subscription to fill in the remaining days.',
      noActiveSubscriptions:
        'No daycare subscription yet. Buy one above, then pick the days in the calendar.'
    }
  },
  errors: {
    invalid_type: ({
      path,
      expected,
      received
    }: {
      path: string
      expected?: string
      received?: string
    }) =>
      `Invalid type in ${path}. ${
        expected && received
          ? `Expected ${expected}, received ${received}.`
          : ''
      }`
  },
  building: {
    title: 'Buildings',
    building: 'Building',
    fields: {
      name: 'Name',
      location: 'Location',
      description: 'Description',
      order: 'Order'
    },
    helpers: {
      orderHint: 'The order of the item in the buildings list.'
    },
    messages: {
      verifyDeletion: 'Are you sure you want to delete the following building?'
    }
  },
  kennel: {
    title: 'Kennels',
    kennel: 'Kennel',
    fields: {
      name: 'Name',
      description: 'Description',
      order: 'Order',
      capacity: 'Capacity',
      building: 'Building'
    },
    helpers: {
      orderHint: 'The order of the item in the kennels list.'
    },
    messages: {
      verifyDeletion: 'Are you sure you want to delete the following kennel?'
    }
  },
  kennellayout: {
    title: 'Kennel layout',
    labels: {
      date: 'Date',
      today: 'Today',
      tomorrow: 'Tomorrow',
      print: 'Print'
    },
    dialog: {
      waitlist: 'Waiting list',
      back: 'Back',
      placeTitle: 'Place {pet}',
      rating: '{n} · {band}',
      ratingBands: {
        poor: 'Poor',
        fair: 'Fair',
        ok: 'OK',
        good: 'Good',
        great: 'Great'
      },
      legend:
        'Compatibility with the pets already in a kennel:  {poor} (1-2) · {fair} (3-4) · {ok} (5-6) · {good} (7-8) · {great} (9-10)',
      free: 'Free',
      freeSummary: '{free} of {total} free',
      noKennels: 'No kennels in this building.',
      noBuildings: 'No buildings yet.',
      assignDone: '{pet} placed in {kennel}.',
      assignFailed: 'Could not place this pet. Nothing was changed.'
    },
    messages: {
      selectKennel: 'Click on a pet, then choose a kennel or the waiting list.',
      nobodyWaiting: 'No pets waiting.'
    }
  },
  financial: {
    noUnpaidBookings: 'No unpaid bookings in the last 90 days.',
    withInvoices: 'Bookings with an invoice',
    title: 'Financial',
    total: 'Total',
    payment: {
      amountDue: 'Amount due',
      amountPaid: 'Amount paid',
      amountRefunded: 'Amount refunded'
    }
  },
  dashboard: {
    account: {
      menu: {
        title: 'Quick menu',
        editCustomer: 'I want to edit my personal details.',
        editContactPeople: 'I want to change my contact people.',
        editPets: 'I want to edit my pet(s) information.',
        addOrViewBooking: 'I want to add, modify or review a booking.',
        addOrViewDaycareDates: 'I want to add, cancel or review daycare dates.'
      }
    }
  },
  // The day's plan: the staff's own board for one day, not a rolling backlog.
  plan: {
    title: "The day's plan",
    empty: 'Nothing is planned for this day yet.',
    mine: 'Assigned to me',
    unclaimed: 'Nobody has taken these',
    others: 'Held by someone else',
    nothingMine: 'Nothing of this day is yours to do.',
    nothingUnclaimed: 'Every task for this day has been taken.',
    taken: 'Taken',
    done: 'Done',
    take: 'Take it',
    release: 'Give it back',
    addTask: 'Add a task',
    fields: {
      title: 'What has to be done',
      note: 'A note (optional)',
      assignToMe: 'Assign it to me',
      titleRequired: 'A task needs something to do'
    }
  },
  overview: {
    title: 'Overview',
    period: 'Period',
    periodDays: (days: number) => `Last ${days} days`
  },
  // Search-first pages still name the search until something is selected.
  listPages: {
    searchCustomers: 'Type to search customers...',
    searchPets: 'Type to search pets...',
    emptyCustomers: 'Search for a customer to see their details.',
    emptyPets: 'Search for a pet to see its details.',
    noPets: 'No pets yet.',
    allPets: 'All pets',
    emptyBookings: 'No bookings yet.',
    emptyContactPeople: 'No contact people yet.',
    noResults: 'Nothing here yet.',
    deleteFailed: 'Deleting failed. Nothing was changed.',
    saveFailed: 'Saving failed. Nothing was changed.',
    cancelFailed: 'Cancelling failed. Nothing was changed.',
    prerequisitePets: 'Add a pet first — this needs one.',
    prerequisiteCustomer: 'Add your details first — this needs them.',
    prerequisiteContactPerson: 'Add a contact person first — this needs one.',
    savedCustomer: 'Your details were saved.',
    savedContactPerson: 'Contact person saved.',
    savedPet: 'Pet saved.',
    petDeleted: 'Pet deleted.',
    deletePet: 'Delete pet',
    deletePetConfirm: (name) =>
      `Delete {0}? Their vaccinations and bookings go with them.`.replace(
        '{0}',
        name
      ),
    contactPersonDeleted: 'Contact person deleted.',
    deleteContactPerson: 'Delete contact person',
    editContactPerson: 'Edit contact person',
    deleteCustomerDetails: 'Delete my details',
    deleteCustomerDetailsConfirm:
      'Remove your customer details from this shop? Pets and bookings have to be gone first — the shop keeps them for its records.',
    customerDetailsDeleted: 'Your details are removed.',
    deleteContactPersonConfirm: (name) =>
      `Delete {0}? This cannot be undone.`.replace('{0}', name),
    savedBooking: 'Booking saved.',
    cancelledBooking: 'Booking cancelled.',
    savedDaycare: 'Daycare dates saved.',
    cancelledDaycare: 'Daycare dates cancelled.',
    purchaseStarted: 'Subscription purchase started.'
  },

  administration: { title: 'Administration' },
  printSummary: {
    arrivals: (n: number) => `${n} arrival${n === 1 ? '' : 's'}`,
    departures: (n: number) => `${n} departure${n === 1 ? '' : 's'}`,
    daycare: (n: number) => `${n} daycare`
  },
  frontDesk: {
    title: 'Today at the desk',
    nothingWaiting: 'Nothing is booked for this day.',
    arrivals: (n: number) => `${n} arrival${n === 1 ? '' : 's'} expected`,
    departures: (n: number) => `${n} departure${n === 1 ? '' : 's'} to prepare`,
    daycare: (n: number) => `${n} daycare visit${n === 1 ? '' : 's'} today`,
    openAgenda: 'Open the agenda',
    openPlan: 'Open the plan'
  },
  needsAttention: {
    title: 'Needs attention',
    nothingWaiting: 'Nothing is waiting for a decision.',
    approvals: (n: number) =>
      `${n} booking${n === 1 ? '' : 's'} await approval`,
    daycare: (n: number) =>
      `${n} daycare date${n === 1 ? '' : 's'} await confirmation`,
    review: (n: number) => `Review ${n} booking${n === 1 ? '' : 's'}`,
    openDaycare: 'Open the daycare calendar'
  },
  accounts: {
    title: 'Accounts',
    create: 'Create account',
    resetPassword: 'Reset a password',
    email: 'Email address',
    name: 'Name',
    password: 'Password',
    rolesLabel: 'Roles',
    account: 'Account',
    required: 'This field is needed.',
    passwordRule: 'At least eight characters.',
    accountCreated: (email: string) => `The account for ${email} is created.`,
    passwordReset: 'The new password is set.'
  },
  openingTimes: { title: 'Opening times' },
  integrations: {
    title: 'Integrations',
    connected: 'Connected',
    failed: 'Connection failed',
    notDeployed: 'Not configured on this deployment',
    backToIntegrations: 'Back to integrations',
    disconnect: 'Disconnect',
    disconnectConfirm:
      'Remove the link to this service? Its account here can be asked again, but nothing is removed on the other side.',
    disconnected: 'The link is removed.'
  },
  labelsPage: {
    title: 'Labels',
    print: 'Print',
    choosePets: 'Choose a pet to print its labels.',
    openBooking: 'Open a booking to print its labels.'
  },
  home: 'Home',
  labelsBookings: 'Booking labels',
  navigation: {
    today: 'Today',
    kennels: 'Kennels',
    queue: 'Queue',
    more: 'More',
    rail: 'Sections',
    menu: 'Menu',
    switchRole: 'View as',
    activeRole: 'Active role',
    frontDesk: 'Front desk',
    backOffice: 'Back office',
    settings: 'Settings',
    myAccount: 'My account',
    allDestinations: 'Everything else'
  },
  context: {
    needsYou: 'Needs you',
    nothingNeedsYou: 'Nothing needs you.',
    approvals: 'Bookings to approve',
    daycareConfirmations: 'Daycare to confirm',
    customerWaiting: 'Bookings to approve',
    customerVaccinations: 'Vaccinations to check'
  },
  pageState: {
    loading: 'Loading',
    emptyFirstTitle: 'Nothing here yet',
    emptyFirstBody: 'Add the first one to get started.',
    emptyTitle: 'No results',
    emptyBody: 'No matches for the current filters.',
    clearFilters: 'Clear filters',
    create: 'Add',
    errorTitle: 'This page could not load',
    retry: 'Retry',
    noAccessTitle: 'Not available for this role',
    noAccessBody: 'This page needs a role your account does not have.',
    goHere: 'Go to the overview',
    back: 'Back'
  },
  document: { title: 'Documents', download: 'Download' }
}

export default lang
