import React, { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../../context/AuthContext";
import { changeUserPassword, getUserProfile, updateUserProfile } from "../../services/api";
import { normalizeRole } from "../../utils/roleRouting";

const COMMON_FIELDS = [
  { key: 'profile_photo', label: 'Profile Photo (URL)', type: 'text', placeholder: 'https://example.com/photo.jpg' },
  { key: 'full_name', label: 'Full Name', type: 'text', placeholder: 'Enter full name' },
  { key: 'mobile_number', label: 'Mobile Number', type: 'text', placeholder: 'Enter mobile number' },
  { key: 'email', label: 'Email', type: 'email', placeholder: 'Enter email' },
  { key: 'address', label: 'Address', type: 'text', placeholder: 'Enter address' },
  { key: 'city', label: 'City', type: 'text', placeholder: 'Enter city' },
  { key: 'state', label: 'State', type: 'text', placeholder: 'Enter state' },
  { key: 'id_verification', label: 'ID Verification (Aadhaar / Document)', type: 'text', placeholder: 'Document number or status' },
];

const ROLE_CONFIG = {
  farmer: {
    heading: 'Farmer Profile',
    fields: [
      { key: 'farmer_name', label: 'Farmer Name', type: 'text' },
      { key: 'farm_name', label: 'Farm Name', type: 'text' },
      { key: 'farm_location', label: 'Farm Location', type: 'text' },
      { key: 'land_area', label: 'Land Area (acre/hectare)', type: 'text' },
      { key: 'crop_types', label: 'Crop Types (comma separated)', type: 'text' },
      { key: 'expected_harvest', label: 'Expected Harvest', type: 'text' },
      { key: 'harvest_date', label: 'Harvest Date', type: 'date' },
      { key: 'bank_details', label: 'Bank Details', type: 'text' },
      { key: 'storage_requirement', label: 'Storage Requirement', type: 'text' },
    ],
  },
  buyer: {
    heading: 'Buyer Profile',
    fields: [
      { key: 'buyer_name', label: 'Buyer Name', type: 'text' },
      { key: 'business_name', label: 'Business Name', type: 'text' },
      { key: 'buyer_type', label: 'Buyer Type (Retailer / Wholesaler)', type: 'text' },
      { key: 'delivery_address', label: 'Delivery Address', type: 'text' },
      { key: 'preferred_crops', label: 'Preferred Crops (comma separated)', type: 'text' },
      { key: 'purchase_quantity', label: 'Purchase Quantity', type: 'text' },
      { key: 'payment_method', label: 'Payment Method (UPI / Bank)', type: 'text' },
    ],
  },
  local_buyer: {
    heading: 'Local Crop Shop Profile',
    fields: [
      { key: 'shop_name', label: 'Shop Name', type: 'text' },
      { key: 'owner_name', label: 'Owner Name', type: 'text' },
      { key: 'location', label: 'Shop Location', type: 'text' },
      { key: 'preferred_crops', label: 'Preferred Crops (comma separated)', type: 'text' },
      { key: 'daily_demand', label: 'Daily Demand (kg/quintal)', type: 'text' },
      { key: 'payment_method', label: 'Payment Method (UPI / Cash / Bank)', type: 'text' },
    ],
  },
  transporter: {
    heading: 'Transporter Profile',
    fields: [
      { key: 'transporter_name', label: 'Transporter Name', type: 'text' },
      { key: 'company_name', label: 'Company Name', type: 'text' },
      { key: 'vehicle_type', label: 'Vehicle Type', type: 'text' },
      { key: 'vehicle_number', label: 'Vehicle Number', type: 'text' },
      { key: 'load_capacity', label: 'Load Capacity', type: 'text' },
      { key: 'service_area', label: 'Service Area (comma separated)', type: 'text' },
      { key: 'driving_license', label: 'Driving License', type: 'text' },
      { key: 'bank_details', label: 'Bank Details', type: 'text' },
    ],
  },
  store: {
    heading: 'Storage Owner Profile',
    fields: [
      { key: 'owner_name', label: 'Owner Name', type: 'text' },
      { key: 'warehouse_name', label: 'Warehouse Name', type: 'text' },
      { key: 'location', label: 'Location', type: 'text' },
      { key: 'storage_capacity', label: 'Storage Capacity', type: 'text' },
      { key: 'available_space', label: 'Available Space', type: 'text' },
      { key: 'storage_type', label: 'Storage Type (Cold / Normal)', type: 'text' },
      { key: 'price_per_day', label: 'Price Per Day', type: 'text' },
      { key: 'security_features', label: 'Security Features (comma separated)', type: 'text' },
    ],
  },
};

const getDisplayRole = (role = '') => {
  const normalized = normalizeRole(role);
  if (normalized === 'store') return 'Storage Owner';
  if (normalized === 'local_buyer') return 'Local Crop Shop';
  return normalized.charAt(0).toUpperCase() + normalized.slice(1);
};

const buildFallbackProfile = (user = {}) => {
  const role = normalizeRole(user?.role);
  return {
    role,
    common_profile: {
      profile_photo: '',
      full_name: user?.name || '',
      mobile_number: user?.phone || '',
      email: user?.email || '',
      address: user?.location || '',
      city: '',
      state: '',
      id_verification: '',
      account_role: role,
      created_date: new Date().toISOString(),
    },
    role_profile: {},
  };
};

const normalizeForInput = (value) => {
  if (Array.isArray(value)) return value.join(', ');
  if (value === null || value === undefined) return '';
  return String(value);
};

const normalizeForPayload = (key, value) => {
  const listFields = new Set(['crop_types', 'preferred_crops', 'service_area', 'security_features']);
  if (listFields.has(key)) {
    return String(value || '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return value;
};

function Profile() {
  const { user, logout, updateUser } = useContext(AuthContext);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [profileData, setProfileData] = useState(() => buildFallbackProfile(user));
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const role = useMemo(() => normalizeRole(profileData?.role || user?.role), [profileData?.role, user?.role]);
  const roleConfig = ROLE_CONFIG[role] || ROLE_CONFIG.farmer;

  const loadProfile = useCallback(async () => {
    if (!user?.id) {
      setProfileData(buildFallbackProfile(user));
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError('');
      const response = await getUserProfile(user.id, user);
      const payload = response?.data || {};

      setProfileData({
        role: normalizeRole(payload?.role || user?.role),
        common_profile: {
          ...buildFallbackProfile(user).common_profile,
          ...(payload?.common_profile || {}),
        },
        role_profile: payload?.role_profile || {},
      });
    } catch (err) {
      setProfileData(buildFallbackProfile(user));
      setError(err?.response?.data?.detail || 'Unable to load profile details. Showing basic data.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleCommonChange = (key, value) => {
    setProfileData((prev) => ({
      ...prev,
      common_profile: {
        ...(prev?.common_profile || {}),
        [key]: value,
      },
    }));
  };

  const handleRoleChange = (key, value) => {
    setProfileData((prev) => ({
      ...prev,
      role_profile: {
        ...(prev?.role_profile || {}),
        [key]: value,
      },
    }));
  };

  const handleSave = async () => {
    if (!user?.id) {
      setError('Missing user id. Please login again.');
      return;
    }

    try {
      setIsSaving(true);
      setError('');
      setNotice('');

      const payload = {
        common_profile: Object.fromEntries(
          Object.entries(profileData.common_profile || {}).map(([key, value]) => [key, normalizeForPayload(key, value)])
        ),
        role_profile: Object.fromEntries(
          Object.entries(profileData.role_profile || {}).map(([key, value]) => [key, normalizeForPayload(key, value)])
        ),
      };

      const response = await updateUserProfile(user.id, payload, user);
      const updated = response?.data || {};

      setProfileData({
        role: normalizeRole(updated?.role || role),
        common_profile: {
          ...profileData.common_profile,
          ...(updated?.common_profile || {}),
        },
        role_profile: {
          ...profileData.role_profile,
          ...(updated?.role_profile || {}),
        },
      });

      updateUser({
        name: updated?.common_profile?.full_name || profileData?.common_profile?.full_name || user?.name,
        email: updated?.common_profile?.email || profileData?.common_profile?.email || user?.email,
        location: updated?.common_profile?.address || profileData?.common_profile?.address || user?.location,
        phone: updated?.common_profile?.mobile_number || profileData?.common_profile?.mobile_number || user?.phone,
        role: updated?.role || role,
      });

      setIsEditing(false);
      setNotice('Profile updated successfully.');
    } catch (err) {
      setError(err?.response?.data?.detail || 'Unable to save profile changes.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleChangePassword = () => {
    setError('');
    setNotice('');
    setPasswordForm({
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    });
    setIsChangingPassword((prev) => !prev);
  };

  const handlePasswordInput = (field, value) => {
    setPasswordForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handlePasswordSubmit = async () => {
    const currentPassword = String(passwordForm.currentPassword || '').trim();
    const newPassword = String(passwordForm.newPassword || '').trim();
    const confirmPassword = String(passwordForm.confirmPassword || '').trim();

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError('Please fill current, new and confirm password.');
      return;
    }
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirm password do not match.');
      return;
    }

    try {
      setIsSaving(true);
      setError('');
      setNotice('');
      await changeUserPassword(user.id, currentPassword, newPassword);
      setNotice('Password changed successfully.');
      setIsChangingPassword(false);
      setPasswordForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
    } catch (err) {
      setError(err?.response?.data?.detail || 'Unable to change password.');
    } finally {
      setIsSaving(false);
    }
  };

  if (!user) {
    return (
      <div className="container mx-auto px-6 py-20">
        <div className="max-w-md mx-auto bg-white rounded-lg shadow-md p-8 text-center">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Please Login</h2>
          <p className="text-gray-600">You need to be logged in to view your profile.</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="container mx-auto px-6 py-20">
        <div className="max-w-3xl mx-auto bg-white rounded-lg shadow-md p-8 text-center">
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Loading Profile</h2>
          <p className="text-gray-600">Fetching your account and role details...</p>
        </div>
      </div>
    );
  }

  const commonProfile = profileData?.common_profile || {};
  const roleProfile = profileData?.role_profile || {};
  const createdDate = commonProfile?.created_date ? new Date(commonProfile.created_date).toLocaleDateString() : '-';
  const photoUrl = String(commonProfile?.profile_photo || '').trim();

  return (
    <div className="container mx-auto px-6 py-20">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-green-800 mb-8 text-center">My Profile</h1>

        <div className="bg-white rounded-xl shadow-md p-8 border border-green-100">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 mb-6">
            <div className="flex items-center">
              <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mr-4 overflow-hidden">
                {photoUrl ? (
                  <img src={photoUrl} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-3xl">👤</span>
                )}
              </div>
              <div>
                <h2 className="text-2xl font-semibold text-gray-800">{commonProfile?.full_name || user.name || 'User'}</h2>
                <p className="text-gray-600">{getDisplayRole(commonProfile?.account_role || role)}</p>
                <p className="text-sm text-gray-500">Created: {createdDate}</p>
              </div>
            </div>

            <div className="flex gap-3">
              {!isEditing ? (
                <button
                  className="bg-green-600 hover:bg-green-700 text-white font-semibold py-2 px-4 rounded-lg"
                  onClick={() => {
                    setIsEditing(true);
                    setError('');
                    setNotice('');
                  }}
                >
                  Edit Profile
                </button>
              ) : (
                <>
                  <button
                    className="bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-2 px-4 rounded-lg"
                    onClick={() => {
                      setIsEditing(false);
                      setNotice('');
                      setError('');
                      loadProfile();
                    }}
                    disabled={isSaving}
                  >
                    Cancel
                  </button>
                  <button
                    className="bg-green-600 hover:bg-green-700 text-white font-semibold py-2 px-4 rounded-lg disabled:opacity-60"
                    onClick={handleSave}
                    disabled={isSaving}
                  >
                    {isSaving ? 'Saving...' : 'Save Changes'}
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="border-t border-b border-gray-200 py-4 mb-6 text-sm text-gray-600">
            Profile Photo | Name | Phone | Email
          </div>

          {error ? <div className="mb-4 rounded-lg border border-red-200 bg-red-50 text-red-700 px-4 py-3">{error}</div> : null}
          {notice ? <div className="mb-4 rounded-lg border border-green-200 bg-green-50 text-green-700 px-4 py-3">{notice}</div> : null}

          <section className="mb-8">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Basic Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {COMMON_FIELDS.map((field) => (
                <div key={field.key}>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{field.label}</label>
                  <input
                    type={field.type}
                    value={normalizeForInput(commonProfile[field.key])}
                    onChange={(e) => handleCommonChange(field.key, e.target.value)}
                    disabled={!isEditing || isSaving}
                    placeholder={field.placeholder || ''}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 disabled:bg-gray-100"
                  />
                </div>
              ))}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Account Role</label>
                <input
                  type="text"
                  value={getDisplayRole(commonProfile?.account_role || role)}
                  disabled
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 bg-gray-100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Created Date</label>
                <input
                  type="text"
                  value={createdDate}
                  disabled
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 bg-gray-100"
                />
              </div>
            </div>
          </section>

          <div className="border-t border-b border-gray-200 py-4 mb-6 text-sm text-gray-600">
            Address | City | Verification
          </div>

          <section className="mb-8">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Role Information - {roleConfig.heading}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {roleConfig.fields.map((field) => (
                <div key={field.key}>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{field.label}</label>
                  <input
                    type={field.type}
                    value={normalizeForInput(roleProfile[field.key])}
                    onChange={(e) => handleRoleChange(field.key, e.target.value)}
                    disabled={!isEditing || isSaving}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 disabled:bg-gray-100"
                  />
                </div>
              ))}
            </div>
          </section>

          <div className="border-t border-b border-gray-200 py-4 mb-6 text-sm text-gray-600">
            Role Information (Farm / Vehicle / Warehouse / Business)
          </div>

          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <button
              className="sm:w-auto w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2 px-4 rounded-lg"
              onClick={() => setIsEditing(true)}
              disabled={isSaving}
            >
              Edit Profile
            </button>
            <button
              className="sm:w-auto w-full bg-slate-600 hover:bg-slate-700 text-white font-semibold py-2 px-4 rounded-lg"
              onClick={handleChangePassword}
            >
              {isChangingPassword ? 'Close Password Panel' : 'Change Password'}
            </button>
          </div>

          {isChangingPassword ? (
            <section className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-5">
              <h4 className="text-lg font-semibold text-slate-800 mb-4">Change Password</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Current Password</label>
                  <input
                    type="password"
                    value={passwordForm.currentPassword}
                    onChange={(e) => handlePasswordInput('currentPassword', e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2"
                    disabled={isSaving}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
                  <input
                    type="password"
                    value={passwordForm.newPassword}
                    onChange={(e) => handlePasswordInput('newPassword', e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2"
                    disabled={isSaving}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Confirm New Password</label>
                  <input
                    type="password"
                    value={passwordForm.confirmPassword}
                    onChange={(e) => handlePasswordInput('confirmPassword', e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2"
                    disabled={isSaving}
                  />
                </div>
              </div>

              <div className="mt-4 flex gap-3">
                <button
                  className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold py-2 px-4 rounded-lg"
                  onClick={handleChangePassword}
                  disabled={isSaving}
                >
                  Cancel
                </button>
                <button
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2 px-4 rounded-lg disabled:opacity-60"
                  onClick={handlePasswordSubmit}
                  disabled={isSaving}
                >
                  {isSaving ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </section>
          ) : null}

          <div className="mt-8 pt-6 border-t border-gray-200">
            <button
              onClick={handleLogout}
              className="w-full bg-red-500 hover:bg-red-600 text-white font-semibold py-3 px-4 rounded-lg transition-colors duration-200"
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Profile;