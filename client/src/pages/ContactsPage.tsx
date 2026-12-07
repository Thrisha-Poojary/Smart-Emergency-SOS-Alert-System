import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Mail,
  Pencil,
  Phone,
  Plus,
  Star,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { ApiError, contactsApi } from '../services/api';
import {
  RELATIONSHIP_OPTIONS,
  type ContactRelationship,
  type EmergencyContact,
} from '../types/contact';

interface ContactFormErrors {
  name?: string;
  relationship?: string;
  phone?: string;
  email?: string;
}

export function ContactsPage() {
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Add/Edit modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<EmergencyContact | null>(null);
  const [name, setName] = useState('');
  const [relationship, setRelationship] = useState<ContactRelationship>('Parent');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [isPrimary, setIsPrimary] = useState(false);
  const [formErrors, setFormErrors] = useState<ContactFormErrors>({});
  const [formServerError, setFormServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Delete confirmation modal state
  const [contactToDelete, setContactToDelete] = useState<EmergencyContact | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadContacts = useCallback(async () => {
    setLoading(true);
    setPageError(null);
    try {
      const response = await contactsApi.list();
      setContacts(response.data?.contacts ?? []);
    } catch (err) {
      setPageError(
        err instanceof ApiError ? err.message : 'Unable to load emergency contacts.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadContacts();
  }, [loadContacts]);

  const openAddModal = () => {
    setEditingContact(null);
    setName('');
    setRelationship('Parent');
    setPhone('');
    setEmail('');
    setIsPrimary(contacts.length === 0);
    setFormErrors({});
    setFormServerError(null);
    setFormOpen(true);
  };

  const openEditModal = (contact: EmergencyContact) => {
    setEditingContact(contact);
    setName(contact.name);
    const validRel = (RELATIONSHIP_OPTIONS as readonly string[]).includes(contact.relationship)
      ? (contact.relationship as ContactRelationship)
      : 'Other';
    setRelationship(validRel);
    setPhone(contact.phone);
    setEmail(contact.email);
    setIsPrimary(Boolean(contact.is_primary));
    setFormErrors({});
    setFormServerError(null);
    setFormOpen(true);
  };

  const closeFormModal = () => {
    if (submitting) return;
    setFormOpen(false);
    setEditingContact(null);
  };

  const validateForm = (): ContactFormErrors => {
    const next: ContactFormErrors = {};
    if (name.trim().length < 2) {
      next.name = 'Full name must be at least 2 characters.';
    }
    if (!(RELATIONSHIP_OPTIONS as readonly string[]).includes(relationship)) {
      next.relationship = 'Please select a valid relationship.';
    }
    if (!/^[0-9+\-\s()]{7,30}$/.test(phone.trim())) {
      next.phone = 'Enter a valid phone number (at least 7 digits).';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    return next;
  };

  const handleSaveContact = async (event: FormEvent) => {
    event.preventDefault();
    setFormServerError(null);
    setSuccessMessage(null);

    const validation = validateForm();
    setFormErrors(validation);
    if (Object.keys(validation).length > 0) {
      return;
    }

    setSubmitting(true);
    const payload = {
      name: name.trim(),
      relationship,
      phone: phone.trim(),
      email: email.trim(),
      isPrimary,
    };

    try {
      if (editingContact) {
        await contactsApi.update(editingContact.id, payload);
        setSuccessMessage(`Updated emergency contact "${payload.name}".`);
      } else {
        await contactsApi.create(payload);
        setSuccessMessage(`Added "${payload.name}" to your emergency contacts.`);
      }
      setFormOpen(false);
      setEditingContact(null);
      await loadContacts();
    } catch (err) {
      if (err instanceof ApiError) {
        setFormServerError(err.message);
        if (err.fieldErrors) {
          setFormErrors({
            name: err.fieldErrors.name?.[0],
            relationship: err.fieldErrors.relationship?.[0],
            phone: err.fieldErrors.phone?.[0],
            email: err.fieldErrors.email?.[0],
          });
        }
      } else {
        setFormServerError('Unable to save emergency contact. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!contactToDelete) return;
    setDeleting(true);
    setPageError(null);
    setSuccessMessage(null);

    try {
      await contactsApi.remove(contactToDelete.id);
      setSuccessMessage(`Removed "${contactToDelete.name}" from your emergency contacts.`);
      setContactToDelete(null);
      await loadContacts();
    } catch (err) {
      setPageError(
        err instanceof ApiError ? err.message : 'Unable to delete emergency contact.'
      );
      setContactToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-5">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>
      </div>

      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-blue-100 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Emergency Contacts</h1>
            <p className="text-sm text-slate-600">
              Trusted people who will receive alerts when you trigger an SOS ({contacts.length}{' '}
              saved).
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 sm:w-auto"
        >
          <Plus className="h-4 w-4" />
          Add Emergency Contact
        </button>
      </div>

      {successMessage && (
        <div className="mt-5 flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 p-3.5 text-sm font-medium text-blue-900">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-blue-600" />
          <span>{successMessage}</span>
        </div>
      )}

      {pageError && (
        <div className="mt-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>{pageError}</span>
        </div>
      )}

      {/* Contacts List / Cards */}
      <div className="mt-6">
        {loading ? (
          <div className="rounded-2xl border border-blue-100 bg-white p-10 text-center text-sm text-slate-500">
            Loading your emergency contacts...
          </div>
        ) : contacts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-blue-200 bg-white p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600">
              <Users className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-slate-900">
              No Emergency Contacts Added Yet
            </h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
              Add family members, close friends, or guardians so your SOS alerts know who to notify.
            </p>
            <button
              type="button"
              onClick={openAddModal}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              Add Your First Contact
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {contacts.map((contact) => (
              <article
                key={contact.id}
                className="flex flex-col justify-between rounded-2xl border border-blue-100 bg-white p-5 shadow-sm transition hover:border-blue-200"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">{contact.name}</h2>
                      <span className="mt-1 inline-block rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                        {contact.relationship}
                      </span>
                    </div>

                    {contact.is_primary && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 ring-1 ring-red-200">
                        <Star className="h-3 w-3 fill-red-600 text-red-600" />
                        Primary
                      </span>
                    )}
                  </div>

                  <div className="mt-4 space-y-2 text-sm text-slate-700">
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4 shrink-0 text-blue-600" />
                      <span>{contact.phone}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4 shrink-0 text-blue-600" />
                      <span className="break-all">{contact.email}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => openEditModal(contact)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setContactToDelete(contact)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Contact Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="contact-modal-title"
        >
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 id="contact-modal-title" className="text-lg font-bold text-slate-900">
                {editingContact ? 'Edit Emergency Contact' : 'Add Emergency Contact'}
              </h2>
              <button
                type="button"
                onClick={closeFormModal}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formServerError && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <span>{formServerError}</span>
              </div>
            )}

            <form onSubmit={handleSaveContact} noValidate className="mt-5 space-y-4">
              <div>
                <label htmlFor="contactName" className="block text-sm font-medium text-slate-700">
                  Full Name <span className="text-red-600">*</span>
                </label>
                <input
                  id="contactName"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Rajesh Sharma"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
                {formErrors.name && (
                  <p className="mt-1 text-xs text-red-600">{formErrors.name}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="contactRelationship"
                  className="block text-sm font-medium text-slate-700"
                >
                  Relationship <span className="text-red-600">*</span>
                </label>
                <select
                  id="contactRelationship"
                  value={relationship}
                  onChange={(e) => setRelationship(e.target.value as ContactRelationship)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                >
                  {RELATIONSHIP_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
                {formErrors.relationship && (
                  <p className="mt-1 text-xs text-red-600">{formErrors.relationship}</p>
                )}
              </div>

              <div>
                <label htmlFor="contactPhone" className="block text-sm font-medium text-slate-700">
                  Phone Number <span className="text-red-600">*</span>
                </label>
                <input
                  id="contactPhone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
                {formErrors.phone && (
                  <p className="mt-1 text-xs text-red-600">{formErrors.phone}</p>
                )}
              </div>

              <div>
                <label htmlFor="contactEmail" className="block text-sm font-medium text-slate-700">
                  Email Address <span className="text-red-600">*</span>
                </label>
                <input
                  id="contactEmail"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="contact@example.com"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
                {formErrors.email && (
                  <p className="mt-1 text-xs text-red-600">{formErrors.email}</p>
                )}
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={isPrimary}
                  onChange={(e) => setIsPrimary(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span>Mark as primary emergency contact</span>
              </label>

              <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeFormModal}
                  disabled={submitting}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
                >
                  {submitting
                    ? 'Saving...'
                    : editingContact
                      ? 'Save Changes'
                      : 'Add Contact'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {contactToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-red-600">
              <Trash2 className="h-5 w-5" />
            </div>
            <h2 id="delete-modal-title" className="mt-4 text-lg font-bold text-slate-900">
              Delete Emergency Contact?
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Are you sure you want to remove <strong>{contactToDelete.name}</strong> (
              {contactToDelete.relationship}) from your emergency contacts?
            </p>

            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setContactToDelete(null)}
                disabled={deleting}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
              >
                {deleting ? 'Deleting...' : 'Delete Contact'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
