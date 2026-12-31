"use client";

import { useState } from "react";
import { searchPlaces } from "@/lib/api";
import type { PlaceSearchResult } from "@/lib/types";
import { SearchIcon } from "./icons";

interface PubSearchAutocompleteProps {
  onSelect: (place: PlaceSearchResult) => void;
  biasLatitude?: number;
  biasLongitude?: number;
}

const MIN_SEARCH_LENGTH = 2;

/** The first part of a result is the pub. The rest says which one it is. */
function splitPlace(name: string) {
  const [pub, ...address] = name.split(",");
  return { pub, address: address.join(",").trim() };
}

export default function PubSearchAutocomplete({
  onSelect,
  biasLatitude,
  biasLongitude,
}: PubSearchAutocompleteProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PlaceSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [message, setMessage] = useState("");

  const search = async (event: React.FormEvent) => {
    event.preventDefault();
    const text = query.trim();
    if (text.length < MIN_SEARCH_LENGTH) {
      setMessage("Type at least 2 letters to search.");
      return;
    }
    setSearching(true);
    setMessage("");
    try {
      const places = await searchPlaces(text, biasLatitude, biasLongitude);
      setResults(places);
      if (!places.length)
        setMessage("No pubs by that name. Try adding the town.");
    } catch (error) {
      console.error("Failed to search places:", error);
      setResults([]);
      setMessage("We couldn’t search just now. Try again.");
    } finally {
      setSearching(false);
    }
  };

  const select = (place: PlaceSearchResult) => {
    onSelect(place);
    setQuery("");
    setResults([]);
    setMessage("");
  };

  return (
    <div className="stack-tight">
      <form onSubmit={(event) => void search(event)}>
        <label htmlFor="pub-search" className="eyebrow">
          Find a pub
        </label>
        <div className="pub-search">
          <SearchIcon />
          <input
            id="pub-search"
            type="search"
            enterKeyHint="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Pub name and town"
          />
          <button type="submit" disabled={searching}>
            {searching ? "Searching…" : "Search"}
          </button>
        </div>
      </form>
      {message && (
        <p role="status" className="notice">
          {message}
        </p>
      )}
      {results.length > 0 && (
        <ul className="pub-list" aria-label="Search results">
          {results.map((place) => {
            const { pub, address } = splitPlace(place.name);
            return (
              <li key={`${place.name}-${place.latitude}-${place.longitude}`}>
                <span>
                  <strong>{pub}</strong>
                  {address && <small>{address}</small>}
                </span>
                <button
                  type="button"
                  aria-label={`Add ${place.name}`}
                  onClick={() => select(place)}
                >
                  Add
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
