import type {
  AdminEvent,
  EventDetail,
  EventInput,
  EventRegistrationItem,
  EventUpdate,
  FeedbackInput,
  FeedbackItem,
  MemberPostInput,
  MemberPostSummary,
  MentorApplicationInput,
  MentorProfile,
  MentorshipActionInput,
  MentorshipRequest,
  MentorshipRequestInput,
  OwnPublicProfile,
  RegistrationStatus,
  UpdatePublicProfileInput,
} from '@strativu/shared';
import { apiRequest } from './client';

// Browser-side calls for profiles, mentors, events, feedback and submissions.

export const updatePublicProfile = (input: UpdatePublicProfileInput) =>
  apiRequest<OwnPublicProfile, UpdatePublicProfileInput>('/account/profile', {
    method: 'PATCH',
    body: input,
  });

export const applyAsMentor = (input: MentorApplicationInput) =>
  apiRequest<MentorProfile, MentorApplicationInput>('/mentors/apply', {
    method: 'POST',
    body: input,
  });

export const updateMentorProfile = (input: MentorApplicationInput) =>
  apiRequest<MentorProfile, MentorApplicationInput>('/mentors/me', {
    method: 'PATCH',
    body: input,
  });

export const requestMentorship = (input: MentorshipRequestInput) =>
  apiRequest<MentorshipRequest, MentorshipRequestInput>('/mentorship/requests', {
    method: 'POST',
    body: input,
  });

export const actOnMentorship = (id: string, input: MentorshipActionInput) =>
  apiRequest<MentorshipRequest, MentorshipActionInput>(`/mentorship/requests/${id}/action`, {
    method: 'POST',
    body: input,
  });

export const registerForEvent = (slug: string) =>
  apiRequest<EventDetail>(`/events/${encodeURIComponent(slug)}/registration`, { method: 'POST' });

export const cancelEventRegistration = (slug: string) =>
  apiRequest<EventDetail>(`/events/${encodeURIComponent(slug)}/registration`, { method: 'DELETE' });

export const sendFeedback = (input: FeedbackInput) =>
  apiRequest<FeedbackItem, FeedbackInput>('/feedback', { method: 'POST', body: input });

export const submitPost = (input: MemberPostInput) =>
  apiRequest<MemberPostSummary, MemberPostInput>('/blog/submissions', {
    method: 'POST',
    body: input,
  });

// Admin

export const adminCreateEvent = (input: EventInput) =>
  apiRequest<AdminEvent, EventInput>('/admin/events', { method: 'POST', body: input });

export const adminUpdateEvent = (id: string, input: EventUpdate) =>
  apiRequest<AdminEvent, EventUpdate>(`/admin/events/${id}`, { method: 'PATCH', body: input });

export const adminDeleteEvent = (id: string) =>
  apiRequest<void>(`/admin/events/${id}`, { method: 'DELETE' });

export const adminSetRegistration = (
  eventId: string,
  registrationId: string,
  status: RegistrationStatus,
) =>
  apiRequest<EventRegistrationItem, { status: RegistrationStatus }>(
    `/admin/events/${eventId}/registrations/${registrationId}`,
    { method: 'PATCH', body: { status } },
  );

export const adminDecideMentor = (memberId: string, status: 'approved' | 'rejected' | 'paused') =>
  apiRequest<MentorProfile, { status: string }>(`/admin/mentors/${memberId}`, {
    method: 'PATCH',
    body: { status },
  });
