import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Droplets,
  FileHeart,
  MapPin,
  Phone,
  Save,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ApiError, profileApi } from '../services/api';

const BLOOD_GROUP_OPTIONS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;

interface ProfileErrors {
  fullName?: string;
  phone?: string;
  bloodGroup?: string;
  medicalNotes?: string;
  address?: string;
}

export function ProfilePage() {
  const { user, setUser } = useAuth();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [medicalNotes, setMedicalNotes] = useState('');
  const [address, setAddress] = useState('');

  const [errors, setErrors] = useState<ProfileErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const resetFormToUser = () => {
    if (!user) return;
    setFullName(user.full_name || '');
    setPhone(user.phone || '');
    setBloodGroup(user.blood_group || '');
    setMedicalNotes(user.medical_notes || '');
    setAddress(user.address || '');
    setErrors({});
    setServerError(null);
  };

  useEffect(() => {
    resetFormToUser();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  if (!user) {
    return null;
  }

  const validate = (): ProfileErrors => {
    const next: ProfileErrors = {};
    if (fullName.trim().length < 2) {
      next.fullName = 'Full name must be at least 2 characters.';
    } else if (fullName.trim().length > 120) {
      next.fullName = 'Full name cannot exceed 120 characters.';
    }

    if (!/^[0-9+\-\s()]{7,30}$/.test(phone.trim())) {
      next.phone = 'Enter a valid phone number (at least 7 digits).';
    }

    if (
      bloodGroup &&
      !(BLOOD_GROUP_OPTIONS as readonly string[]).includes(bloodGroup)
    ) {
      next.bloodGroup = 'Please choose a valid blood group.';
    }

    if (medicalNotes.trim().length > 1000) {
      next.medicalNotes = 'Medical notes cannot exceed 1000 characters.';
    }

    if (address.trim().length > 255) {
      next.address = 'Address cannot exceed 255 characters.';
    }

    return next;
  };

  const handleCancel = () => {
    resetFormToUser();
    setSuccessMessage(null);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setServerError(null);
    setSuccessMessage(null);

    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setSaving(true);
    try {
      const response = await profileApi.update({
        fullName: fullName.trim(),
        phone: phone.trim(),
        bloodGroup: bloodGroup ? bloodGroup : null,
        medicalNotes: medicalNotes.trim() ? medicalNotes.trim() : null,
        address: address.trim() ? address.trim() : null,
      });

      if (response.data?.user) {
        setUser(response.data.user);
      }
      setSuccessMessage('Your profile changes have been saved.');
    } catch (err) {
      if (err instanceof ApiError) {
        setServerError(err.message);
        if (err.fieldErrors) {
          setErrors({
            fullName: err.fieldErrors.fullName?.[0],
            phone: err.fieldErrors.phone?.[0],
            bloodGroup: err.fieldErrors.bloodGroup?.[0],
            medicalNotes: err.fieldErrors.medicalNotes?.[0],
            address: err.fieldErrors.address?.[0],
          });
        }
      } else {
        setServerError('Unable to save profile changes. Please try again.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>
      </div>

      <div className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-3 border-b border-blue-100 pb-5">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white">
            <UserIcon className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Profile &amp; Emergency Details</h1>
            <p className="text-xs text-slate-500">
              Keep your personal and medical information up to date for emergencies.
            </p>
          </div>
        </div>

        {successMessage && (
          <div className="mt-5 flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 p-3.5 text-sm font-medium text-blue-900">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-blue-600" />
            <span>{successMessage}</span>
          </div>
        )}

        {serverError && (
          <div className="mt-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="profileFullName" className="block text-sm font-medium text-slate-700">
                Full Name <span className="text-red-600">*</span>
              </label>
              <input
                id="profileFullName"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
              {errors.fullName && (
                <p className="mt-1 text-xs text-red-600">{errors.fullName}</p>
              )}
            </div>

            <div>
              <label htmlFor="profileEmail" className="block text-sm font-medium text-slate-700">
                Email Address (Login ID)
              </label>
              <input
                id="profileEmail"
                type="email"
                value={user.email}
                disabled
                className="mt-1 w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500"
              />
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="profilePhone" className="block text-sm font-medium text-slate-700">
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-blue-600" />
                  Phone Number <span className="text-red-600">*</span>
                </span>
              </label>
              <input
                id="profilePhone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
              {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone}</p>}
            </div>

            <div>
              <label htmlFor="profileBloodGroup" className="block text-sm font-medium text-slate-700">
                <span className="inline-flex items-center gap-1.5">
                  <Droplets className="h-3.5 w-3.5 text-red-600" />
                  Blood Group
                </span>
              </label>
              <select
                id="profileBloodGroup"
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                <option value="">Not specified</option>
                {BLOOD_GROUP_OPTIONS.map((group) => (
                  <option key={group} value={group}>
                    {group}
                  </option>
                ))}
              </select>
              {errors.bloodGroup && (
                <p className="mt-1 text-xs text-red-600">{errors.bloodGroup}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="profileAddress" className="block text-sm font-medium text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-blue-600" />
                Home / Campus Address
              </span>
            </label>
            <input
              id="profileAddress"
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="e.g., Hostel Block B, Mangaluru"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
            {errors.address && <p className="mt-1 text-xs text-red-600">{errors.address}</p>}
          </div>

          <div>
            <label htmlFor="profileMedicalNotes" className="block text-sm font-medium text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <FileHeart className="h-3.5 w-3.5 text-red-600" />
                Medical Notes (Allergies, Conditions, Medications)
              </span>
            </label>
            <textarea
              id="profileMedicalNotes"
              rows={3}
              value={medicalNotes}
              onChange={(e) => setMedicalNotes(e.target.value)}
              placeholder="Optional: e.g., Penicillin allergy, asthma inhaler in bag"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
            {errors.medicalNotes && (
              <p className="mt-1 text-xs text-red-600">{errors.medicalNotes}</p>
            )}
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={handleCancel}
              disabled={saving}
              className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Saving Changes...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
