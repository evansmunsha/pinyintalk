"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Search } from "lucide-react";
import { Bi } from "@/components/Bi";
import { ToneTextInput } from "@/components/ToneTextInput";
import { TEACHER_LEVELS, TEACHER_TOPICS } from "@/lib/teacher-options";

type Filters = { q: string; country: string; topic: string; level: string };

// Search box and filters above the teacher cards. The choice is kept in the page address.
export function TeacherFilters({ initial, countries }: { initial: Filters; countries: { code: string; name: string }[] }) {
  const router = useRouter();
  const [filters, setFilters] = useState(initial);
  const [pending, start] = useTransition();

  function open(next: Filters) {
    setFilters(next);
    start(() => router.push(`/community/teachers?${new URLSearchParams(Object.entries(next).filter(([, value]) => value))}`));
  }
  const choose = (key: keyof Filters) => (event: React.ChangeEvent<HTMLSelectElement>) => open({ ...filters, [key]: event.target.value });

  return (
    <form className="form-stack" onSubmit={(event) => { event.preventDefault(); open(filters); }}>
      <div className="form-field">
        <ToneTextInput
          value={filters.q}
          onChange={(q) => setFilters({ ...filters, q })}
          inputProps={{ "aria-label": "Search teachers", placeholder: "Míngzi — Name", maxLength: 60 }}
        />
        <button className="button" disabled={pending}><Search size={16} aria-hidden="true" /><Bi label={{ py: "Sōusuǒ", en: "Search" }} reportable={false} /></button>
      </div>
      <div className="form-field teacher-filter-row">
        <select aria-label="Country" value={filters.country} onChange={choose("country")}>
          <option value="">Suǒyǒu guójiā — All countries</option>
          {countries.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
        </select>
        <select aria-label="Topic" value={filters.topic} onChange={choose("topic")}>
          <option value="">Suǒyǒu zhǔtí — All topics</option>
          {Object.entries(TEACHER_TOPICS).map(([key, label]) => <option key={key} value={key}>{label.py} — {label.en}</option>)}
        </select>
        <select aria-label="Level" value={filters.level} onChange={choose("level")}>
          <option value="">Suǒyǒu shuǐpíng — All levels</option>
          {Object.entries(TEACHER_LEVELS).map(([key, label]) => <option key={key} value={key}>{label.py} — {label.en}</option>)}
        </select>
      </div>
    </form>
  );
}
