import { useEffect, useState } from "react";
import PhilippineAddressFields from "../components/PhilippineAddressFields";
import { useAuth } from "../context/AuthContext";
import { fullDeliveryAddress } from "../utils/format";

const PAYMENT_OPTIONS = ["GCash", "Cash on Delivery"];
const MAX_AVATAR_SIZE = 5 * 1024 * 1024;

export default function Profile({ go, orders = [] }) {
  const { customer, logout, updateProfile, uploadAvatar } = useAuth();
  const [edit, setEdit] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [savingPref, setSavingPref] = useState(false);
  const [profileNotice, setProfileNotice] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [mobile, setMobile] = useState("");
  const [birthday, setBirthday] = useState("");
  const [address, setAddress] = useState({
    province: "",
    provinceCode: "",
    city: "",
    cityCode: "",
    barangay: "",
    houseLotNumber: "",
    street: "",
    deliveryAddress: "",
    postalCode: "",
    deliveryInstructions: "",
  });
  const [paymentPref, setPaymentPref] = useState("GCash");

  const hydrateForm = (cust) => {
    if (!cust) return;
    setFirstName(cust.firstName || (cust.fullName ? cust.fullName.split(/\s+/)[0] : "") || "");
    setLastName(
      cust.lastName || (cust.fullName ? cust.fullName.split(/\s+/).slice(1).join(" ") : "") || ""
    );
    setMobile(cust.mobile || "");
    setBirthday(cust.birthday ? String(cust.birthday).slice(0, 10) : "");
    setAddress({
      province: cust.savedAddress?.province || "",
      provinceCode: cust.savedAddress?.provinceCode || "",
      city: cust.savedAddress?.city || "",
      cityCode: cust.savedAddress?.cityCode || "",
      barangay: cust.savedAddress?.barangay || "",
      houseLotNumber: cust.savedAddress?.houseLotNumber || "",
      street: cust.savedAddress?.street || cust.savedAddress?.deliveryAddress || "",
      deliveryAddress: cust.savedAddress?.deliveryAddress || "",
      postalCode: cust.savedAddress?.postalCode || "",
      deliveryInstructions: cust.savedAddress?.deliveryInstructions || "",
    });
    const pref = cust.paymentPreference;
    setPaymentPref(pref === "GCash" || pref === "Cash on Delivery" ? pref : "GCash");
  };

  useEffect(() => {
    hydrateForm(customer);
  }, [customer]);

  if (!customer) {
    return (
      <main className="empty-state cart-empty">
        <h1>Your handmade corner awaits.</h1>
        <p>Create an account or sign in to view your profile and orders.</p>
        <button className="btn primary" onClick={() => go("auth")}>
          Sign In
        </button>
      </main>
    );
  }

  const displayName = customer.fullName || customer.email || "Friend";
  const initials =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "ML";

  const latestOrder = orders[0] || null;
  const effectiveAddress =
    customer.savedAddress?.province || customer.savedAddress?.deliveryAddress
      ? customer.savedAddress
      : latestOrder;

  const handleAvatarChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setProfileNotice("Please choose a PNG, JPEG, or WebP profile picture.");
      return;
    }
    setUploadingAvatar(true);
    setProfileNotice("");
    try {
      await uploadAvatar(file);
      setProfileNotice("Profile picture updated and saved.");
    } catch (err) {
      setProfileNotice(err?.message || "Unable to upload profile picture.");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveProfile = async (event) => {
    event.preventDefault();
    const trimmedFirst = firstName.trim();
    const trimmedLast = lastName.trim();
    if (!trimmedFirst || !trimmedLast) {
      setProfileNotice("Please enter both your first name and last name.");
      return;
    }
    setSaving(true);
    setProfileNotice("");
    try {
      await updateProfile({
        firstName: trimmedFirst,
        lastName: trimmedLast,
        fullName: `${trimmedFirst} ${trimmedLast}`.trim(),
        mobile: mobile.trim(),
        birthday: birthday.trim(),
        savedAddress: address,
      });
      setEdit(false);
      setProfileNotice("Your profile and address details have been saved.");
    } catch (error) {
      setProfileNotice(error?.message || "Unable to save profile changes.");
    } finally {
      setSaving(false);
    }
  };

  const handleCancelEdit = () => {
    hydrateForm(customer);
    setEdit(false);
    setProfileNotice("");
  };

  const handleSavePaymentPref = async (nextMethod) => {
    setPaymentPref(nextMethod);
    setSavingPref(true);
    setProfileNotice("");
    try {
      await updateProfile({ paymentPreference: nextMethod });
      setProfileNotice(`Preferred payment method set to ${nextMethod}.`);
    } catch (error) {
      setProfileNotice(error?.message || "Unable to save payment preference.");
    } finally {
      setSavingPref(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    go("home");
  };

  return (
    <main className="profile-page section">
      <div className="profile-head">
        {customer.avatarUrl ? (
          <img
            src={customer.avatarUrl}
            alt={displayName}
            referrerPolicy="no-referrer"
            className="avatar"
            style={{ width: "68px", height: "68px", borderRadius: "50%", objectFit: "cover" }}
          />
        ) : (
          <div className="avatar">{initials}</div>
        )}
        <div>
          <span className="eyebrow">MY PROFILE</span>
          <h1>Hello, {displayName.split(" ")[0]}</h1>
          <p>
            Signed in with {customer.provider === "google" ? "Google" : "email"}
          </p>
        </div>
        {!edit && (
          <button
            className="btn secondary"
            type="button"
            onClick={() => {
              setProfileNotice("");
              setEdit(true);
            }}
          >
            Edit Profile
          </button>
        )}
      </div>

      {profileNotice && <p className="inline-notice">{profileNotice}</p>}

      {edit ? (
        <form className="saved-address" onSubmit={handleSaveProfile} style={{ padding: "24px", display: "grid", gap: "16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
            <div>
              <h2>Edit Profile &amp; Philippine Delivery Address</h2>
              <p style={{ margin: 0, color: "var(--muted)" }}>
                Changes save directly to your customer account in Supabase.
              </p>
            </div>
            <label style={{ cursor: "pointer", fontWeight: 600 }}>
              {uploadingAvatar ? "Uploading photo…" : "Upload Profile Picture"}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                disabled={uploadingAvatar}
                onChange={handleAvatarChange}
                style={{ display: "block", marginTop: "6px" }}
              />
            </label>
          </div>

          <div className="form-grid">
            <label>
              First Name *
              <input
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="First name"
              />
            </label>
            <label>
              Last Name *
              <input
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Last name"
              />
            </label>
            <label>
              Email Address
              <input disabled value={customer.email} readOnly />
            </label>
            <label>
              Contact Number *
              <input
                required
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="+63 900 000 0000"
              />
            </label>
            <label>
              Birthday (Optional)
              <input
                type="date"
                value={birthday}
                onChange={(e) => setBirthday(e.target.value)}
              />
            </label>
          </div>

          <h3 style={{ marginBottom: 0 }}>Philippine Delivery Address</h3>
          <PhilippineAddressFields
            value={address}
            onChange={setAddress}
            required={false}
            showInstructions
          />

          <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end", marginTop: "8px" }}>
            <button type="button" className="btn secondary" onClick={handleCancelEdit} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn primary" disabled={saving}>
              {saving ? "Saving Changes…" : "Save Changes"}
            </button>
          </div>
        </form>
      ) : (
        <div className="profile-grid">
          <section>
            <h2>Personal Information</h2>
            <label>
              First Name
              <input disabled value={customer.firstName || firstName} readOnly />
            </label>
            <label>
              Last Name
              <input disabled value={customer.lastName || lastName} readOnly />
            </label>
            <label>
              Email Address
              <input disabled value={customer.email} readOnly />
            </label>
            <label>
              Contact Number
              <input disabled value={customer.mobile || "Not provided"} readOnly />
            </label>
            {customer.birthday && (
              <label>
                Birthday
                <input disabled value={customer.birthday} readOnly />
              </label>
            )}
          </section>

          <section>
            <h2>Saved Philippine Address</h2>
            <div className="saved-address">
              {effectiveAddress ? (
                <>
                  <b>
                    {customer.savedAddress?.province
                      ? "Saved Delivery Address"
                      : "Most Recent Order Address"}
                  </b>
                  <p>{fullDeliveryAddress(effectiveAddress)}</p>
                  {customer.savedAddress?.deliveryInstructions && (
                    <small style={{ display: "block", color: "var(--muted)" }}>
                      Note: {customer.savedAddress.deliveryInstructions}
                    </small>
                  )}
                  <button type="button" onClick={() => setEdit(true)}>
                    Edit Profile &amp; Address
                  </button>
                </>
              ) : (
                <>
                  <b>No saved address yet</b>
                  <p>Save your Philippine address for faster checkout.</p>
                  <button type="button" onClick={() => setEdit(true)}>
                    Add address
                  </button>
                </>
              )}
            </div>

            <h2>Payment Preference</h2>
            <div className="saved-address">
              <label>
                Preferred Payment Method (GCash or COD)
                <select
                  value={paymentPref}
                  disabled={savingPref}
                  onChange={(e) => void handleSavePaymentPref(e.target.value)}
                >
                  {PAYMENT_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>
              <p style={{ marginTop: "6px" }}>
                Automatically pre-selected at checkout.
              </p>
            </div>
          </section>

          <aside>
            <button onClick={() => go("orders")}>
              <b>My Orders</b>
              <span>View and track your handmade orders →</span>
            </button>
            <button onClick={() => setEdit(true)}>
              <b>Edit Profile &amp; Photo</b>
              <span>Update name, photo, birthday, and PSGC address →</span>
            </button>
            <button onClick={handleLogout}>
              <b>Logout</b>
              <span>See you again soon →</span>
            </button>
          </aside>
        </div>
      )}
    </main>
  );
}
