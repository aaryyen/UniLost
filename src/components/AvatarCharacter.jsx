import React from 'react';
import { getInitials } from '../services/experienceService';
import './AvatarCharacter.css';

export default function AvatarCharacter({ profile, size = 'md', className = '' }) {
  const name = profile?.meta?.name || 'Campus Member';
  const featuredBadge = profile?.featuredBadge;

  return (
    <div className={`avatar-character avatar-character--${size} ${className}`.trim()}>
      <div className="avatar-character__mark">{getInitials(name)}</div>
      {featuredBadge && (
        <span className="avatar-character__badge">{featuredBadge.label}</span>
      )}
    </div>
  );
}
