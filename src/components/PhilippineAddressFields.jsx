import { useEffect, useId, useMemo, useState } from "react";
import { fetchBarangaysByCity, fetchCitiesByProvince, fetchProvinces } from "../api/locations";

export default function PhilippineAddressFields({
  value = {},
  onChange,
  required = true,
  showInstructions = true,
}) {
  const uid = useId();
  const [provinces, setProvinces] = useState([]);
  const [cities, setCities] = useState([]);
  const [barangays, setBarangays] = useState([]);
  const [loadingProvinces, setLoadingProvinces] = useState(true);
  const [loadingCities, setLoadingCities] = useState(false);
  const [loadingBarangays, setLoadingBarangays] = useState(false);
  const [locationError, setLocationError] = useState("");
  const [searchFilter, setSearchFilter] = useState("");

  useEffect(() => {
    let active = true;
    setLoadingProvinces(true);
    fetchProvinces()
      .then((list) => {
        if (!active) return;
        setProvinces(list);
        setLocationError("");
      })
      .catch(() => {
        if (active) setLocationError("Could not load Philippine provinces from PSGC.");
      })
      .finally(() => {
        if (active) setLoadingProvinces(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Resolve province code automatically if saved address has name but no code
  const selectedProvince = useMemo(() => {
    if (value.provinceCode) {
      return provinces.find((p) => p.code === value.provinceCode) || null;
    }
    if (value.province) {
      return (
        provinces.find(
          (p) => p.name.toLowerCase() === String(value.province).trim().toLowerCase()
        ) || null
      );
    }
    return null;
  }, [provinces, value.provinceCode, value.province]);

  useEffect(() => {
    const pCode = selectedProvince?.code || value.provinceCode;
    if (!pCode) {
      setCities([]);
      return;
    }
    let active = true;
    setLoadingCities(true);
    fetchCitiesByProvince(pCode)
      .then((list) => {
        if (active) setCities(list);
      })
      .catch(() => {
        if (active) setCities([]);
      })
      .finally(() => {
        if (active) setLoadingCities(false);
      });
    return () => {
      active = false;
    };
  }, [selectedProvince?.code, value.provinceCode]);

  const selectedCity = useMemo(() => {
    if (value.cityCode) {
      return cities.find((c) => c.code === value.cityCode) || null;
    }
    if (value.city) {
      return (
        cities.find((c) => c.name.toLowerCase() === String(value.city).trim().toLowerCase()) ||
        null
      );
    }
    return null;
  }, [cities, value.cityCode, value.city]);

  useEffect(() => {
    const cCode = selectedCity?.code || value.cityCode;
    if (!cCode) {
      setBarangays([]);
      return;
    }
    let active = true;
    setLoadingBarangays(true);
    fetchBarangaysByCity(cCode)
      .then((list) => {
        if (active) setBarangays(list);
      })
      .catch(() => {
        if (active) setBarangays([]);
      })
      .finally(() => {
        if (active) setLoadingBarangays(false);
      });
    return () => {
      active = false;
    };
  }, [selectedCity?.code, value.cityCode]);

  const filteredProvinces = useMemo(() => {
    const q = searchFilter.trim().toLowerCase();
    if (!q) return provinces;
    return provinces.filter((p) => p.name.toLowerCase().includes(q));
  }, [provinces, searchFilter]);

  const handleProvinceChange = (code) => {
    const match = provinces.find((p) => p.code === code);
    onChange({
      ...value,
      province: match ? match.name : "",
      provinceCode: match ? match.code : "",
      city: "",
      cityCode: "",
      barangay: "",
    });
  };

  const handleCityChange = (code) => {
    const match = cities.find((c) => c.code === code);
    onChange({
      ...value,
      city: match ? match.name : "",
      cityCode: match ? match.code : "",
      barangay: "",
    });
  };

  const handleBarangayChange = (name) => {
    onChange({
      ...value,
      barangay: name,
    });
  };

  const handleHouseStreet = (field, text) => {
    const next = { ...value, [field]: text };
    next.deliveryAddress = [next.houseLotNumber, next.street].filter(Boolean).join(", ");
    onChange(next);
  };

  return (
    <div className="psgc-address-fields" style={{ display: "grid", gap: "10px" }}>
      {locationError && <p className="inline-notice">{locationError}</p>}

      <div className="form-grid">
        <label htmlFor={`${uid}-province`}>
          Province *
          <select
            id={`${uid}-province`}
            required={required}
            value={selectedProvince?.code || value.provinceCode || ""}
            disabled={loadingProvinces}
            onChange={(e) => handleProvinceChange(e.target.value)}
          >
            <option value="">
              {loadingProvinces ? "Loading Philippine provinces…" : "Select province"}
            </option>
            {filteredProvinces.map((p) => (
              <option key={p.code} value={p.code}>
                {p.name}
              </option>
            ))}
          </select>
        </label>

        <label htmlFor={`${uid}-city`}>
          City / Municipality *
          <select
            id={`${uid}-city`}
            required={required}
            value={selectedCity?.code || value.cityCode || ""}
            disabled={loadingCities || (!selectedProvince && !value.provinceCode)}
            onChange={(e) => handleCityChange(e.target.value)}
          >
            <option value="">
              {loadingCities
                ? "Loading cities/municipalities…"
                : selectedProvince || value.provinceCode
                  ? "Select city / municipality"
                  : "Select province first"}
            </option>
            {cities.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>
        </label>

        <label htmlFor={`${uid}-barangay`}>
          Barangay *
          <select
            id={`${uid}-barangay`}
            required={required}
            value={value.barangay || ""}
            disabled={loadingBarangays || (!selectedCity && !value.cityCode)}
            onChange={(e) => handleBarangayChange(e.target.value)}
          >
            <option value="">
              {loadingBarangays
                ? "Loading barangays…"
                : selectedCity || value.cityCode
                  ? "Select barangay"
                  : "Select city/municipality first"}
            </option>
            {barangays.map((b) => (
              <option key={b.code} value={b.name}>
                {b.name}
              </option>
            ))}
          </select>
        </label>

        <label htmlFor={`${uid}-postal`}>
          Postal Code *
          <input
            id={`${uid}-postal`}
            required={required}
            value={value.postalCode || ""}
            onChange={(e) => onChange({ ...value, postalCode: e.target.value })}
            placeholder="e.g. 6100"
          />
        </label>
      </div>

      <div className="form-grid">
        <label htmlFor={`${uid}-street`}>
          Street / Subdivision *
          <input
            id={`${uid}-street`}
            required={required}
            value={value.street || ""}
            onChange={(e) => handleHouseStreet("street", e.target.value)}
            placeholder="Street name / Subdivision"
          />
        </label>
      </div>

      {showInstructions && (
        <label htmlFor={`${uid}-notes`}>
          Additional Address Description
          <textarea
            id={`${uid}-notes`}
            value={value.deliveryInstructions || ""}
            onChange={(e) => onChange({ ...value, deliveryInstructions: e.target.value })}
            placeholder="Landmark, gate color, or delivery instructions"
          />
        </label>
      )}
    </div>
  );
}
