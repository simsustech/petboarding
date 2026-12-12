# ADR 007: the front desk reads only the customer details the front desk needs

- Status: accepted
- Date: 2026-12-11
- Context: operator instruction, and the field inventory in `.pi/notes/customer-data-visibility.md`

## Context

Every employee procedure returned the whole customer record, and the desk's record band rendered
all of it — the home address, the postal code and the city of every customer. No employee surface
reads those fields: the print sheets render pet and booking labels and the kennel layout
(`packages/app/src/pages/print`, `components/print`), the booking and pet flows read the name, the
telephone number and the pets. The address was there because the record had it, not because the
job needed it.

A field hidden in the card is still a field hidden badly: the same payload is one browser tab away
from the person it is meant to be hidden from, and the *write* path (`employee.updateCustomer`,
`employee.createCustomer`) carried the field set too.

## Decision

**The address block — `address`, `postalCode`, `city` — is administrator-only.** It is not sent to
an employee caller; the employee projection does not select it, and the employee input schemas do
not accept it. The rest of the record stays where it is: the name, the telephone number and the
e-mail are what the desk phones and writes about, the veterinarian stays readable because a dog
may need its own doctor, and comments and rating are the desk's own notes.

**Creating a customer is administrator-only.** The front desk used to create one for a phone-in
(`employee.createCustomer`); the operator's rule removes the desk's access to the fields a new
customer needs, so the act moves to `/admin/customers`, where the address is part of the form.

## Consequences

- `packages/api/src/repositories/customer.ts` gains two projections (employee and administrator); a
  caller cannot opt into the wide one.
- `trpc/admin/customers.ts` is the only place that reads and writes the address block, and
  `/admin/customers/{,:id}` is its screen.
- The desk's "Add customer" control and its dialog are removed; a desk-created pet and contact
  person stay, because they hang off a customer that already exists.
- `CustomerCard` needs no second variant: its field list already drops a field the record does not
  carry, so the same component states less to an employee and everything to an administrator.
- A spec must assert the *raw* payload, not the rendered card: the UI test passes while the API
  still sends the address.
