import type {
  AdminMentorCreateInput,
  AdminMentorDetail,
  AdminMentorUpdateInput,
  AdminEvent,
  BookingInput,
  EventCategory,
  EventCategoryInput,
  EventCategoryUpdate,
  SessionFeedbackInput,
  SettingKey,
  SiteSettings,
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
  ImportApplicationsInput,
  ImportApplicationsResult,
  UpdateApplicationInput,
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

// --- mentorship programme ---------------------------------------------------------------

export const recordBooking = (body: BookingInput) =>
  apiRequest<{ ok: true }, BookingInput>('/mentorship/bookings', { method: 'POST', body });

export const sendSessionFeedback = (body: SessionFeedbackInput) =>
  apiRequest<{ ok: true }, SessionFeedbackInput>('/mentorship/feedback', { method: 'POST', body });

export const adminSaveSettings = <K extends SettingKey>(key: K, body: SiteSettings[K]) =>
  apiRequest<SiteSettings[K], SiteSettings[K]>(`/admin/settings/${key}`, { method: 'PUT', body });

export const adminCreateCategory = (body: EventCategoryInput) =>
  apiRequest<EventCategory, EventCategoryInput>('/admin/event-categories', {
    method: 'POST',
    body,
  });

export const adminUpdateCategory = (id: string, body: EventCategoryUpdate) =>
  apiRequest<EventCategory, EventCategoryUpdate>(`/admin/event-categories/${id}`, {
    method: 'PATCH',
    body,
  });

export const adminDeleteCategory = (id: string) =>
  apiRequest<void>(`/admin/event-categories/${id}`, { method: 'DELETE' });

export const adminUpdateMentor = (
  memberId: string,
  body: { featured?: boolean; sortOrder?: number },
) =>
  apiRequest<MentorProfile, { featured?: boolean; sortOrder?: number }>(
    `/admin/mentors/${memberId}`,
    {
      method: 'PATCH',
      body,
    },
  );

export const adminCreateMentor = (body: AdminMentorCreateInput) =>
  apiRequest<AdminMentorDetail, AdminMentorCreateInput>('/admin/mentors', { method: 'POST', body });

export const adminEditMentor = (memberId: string, body: AdminMentorUpdateInput) =>
  apiRequest<AdminMentorDetail, AdminMentorUpdateInput>(`/admin/mentors/${memberId}`, {
    method: 'PUT',
    body,
  });

// --- mentorship applications (admin) -----------------------------------------------------
const APPLICATIONS = '/admin/mentorship/applications';

export const adminImportApplications = (body: ImportApplicationsInput) =>
  apiRequest<ImportApplicationsResult, ImportApplicationsInput>(`${APPLICATIONS}/import`, {
    method: 'POST',
    body,
  });

export const adminUpdateApplication = (id: string, body: UpdateApplicationInput) =>
  apiRequest<{ ok: true }, UpdateApplicationInput>(`${APPLICATIONS}/${id}`, {
    method: 'PATCH',
    body,
  });

export const adminDeleteApplication = (id: string) =>
  apiRequest<void>(`${APPLICATIONS}/${id}`, { method: 'DELETE' });
