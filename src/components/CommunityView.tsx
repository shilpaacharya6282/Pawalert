import { useState } from 'react';
import { Flag, Heart, PhoneCall, Plus, ShieldCheck, Users } from 'lucide-react';
import type { CommunityPost, RescueRequest, Shelter, VolunteerProfile } from '../types';

interface CommunityViewProps {
  posts: CommunityPost[];
  volunteers: VolunteerProfile[];
  rescueRequests: RescueRequest[];
  shelters: Shelter[];
  onAddPost: (post: { category: CommunityPost['category']; title: string; body: string }) => void;
  onLikePost: (id: string) => void;
  onFlagContent: (targetType: 'CommunityPost', targetId: string, reason: string) => void;
  onRegisterVolunteer: (vol: { name: string; area: string; radiusKm: number; availability: string }) => void;
  onSubmitRescue: (req: { title: string; urgency: RescueRequest['urgency']; area: string; description: string }) => void;
}

export function CommunityView({
  posts,
  volunteers,
  rescueRequests,
  shelters,
  onAddPost,
  onLikePost,
  onFlagContent,
  onRegisterVolunteer,
  onSubmitRescue,
}: CommunityViewProps) {
  const [subTab, setSubTab] = useState<'feed' | 'volunteers' | 'emergency'>('feed');
  const [showPostForm, setShowPostForm] = useState(false);
  const [postCategory, setPostCategory] = useState<CommunityPost['category']>('Rescue Story');
  const [postTitle, setPostTitle] = useState('');
  const [postBody, setPostBody] = useState('');

  const [volName, setVolName] = useState('');
  const [volArea, setVolArea] = useState('');
  const [volRadius, setVolRadius] = useState(5);
  const [volAvail, setVolAvail] = useState('Evenings & Weekends');

  const [rqTitle, setRqTitle] = useState('');
  const [rqArea, setRqArea] = useState('');
  const [rqUrgency, setRqUrgency] = useState<RescueRequest['urgency']>('High');
  const [rqDesc, setRqDesc] = useState('');

  function handlePostSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!postTitle.trim() || !postBody.trim()) return;
    onAddPost({ category: postCategory, title: postTitle.trim(), body: postBody.trim() });
    setPostTitle('');
    setPostBody('');
    setShowPostForm(false);
  }

  function handleVolSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!volName.trim() || !volArea.trim()) return;
    onRegisterVolunteer({
      name: volName.trim(),
      area: volArea.trim(),
      radiusKm: volRadius,
      availability: volAvail,
    });
    setVolName('');
    setVolArea('');
  }

  function handleRescueSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!rqTitle.trim() || !rqArea.trim()) return;
    onSubmitRescue({
      title: rqTitle.trim(),
      urgency: rqUrgency,
      area: rqArea.trim(),
      description: rqDesc.trim() || 'Assistance requested for animal safety.',
    });
    setRqTitle('');
    setRqArea('');
    setRqDesc('');
  }

  return (
    <div className="space-y-6">
      {/* Sub-navigation segmented bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#EFEAE1] dark:bg-[#182124] border border-[#E5DFD5] dark:border-[#2A373B]">
          <button
            onClick={() => setSubTab('feed')}
            className={`min-h-[38px] px-4 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
              subTab === 'feed'
                ? 'bg-white dark:bg-[#222D31] text-[#182124] dark:text-[#F4F1EC] shadow-xs'
                : 'text-[#5A6569] dark:text-[#A3B1B5] hover:text-[#182124] dark:hover:text-[#F4F1EC]'
            }`}
          >
            Care Feed
          </button>
          <button
            onClick={() => setSubTab('volunteers')}
            className={`min-h-[38px] px-4 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
              subTab === 'volunteers'
                ? 'bg-white dark:bg-[#222D31] text-[#182124] dark:text-[#F4F1EC] shadow-xs'
                : 'text-[#5A6569] dark:text-[#A3B1B5] hover:text-[#182124] dark:hover:text-[#F4F1EC]'
            }`}
          >
            Volunteer Network
          </button>
          <button
            onClick={() => setSubTab('emergency')}
            className={`min-h-[38px] px-4 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
              subTab === 'emergency'
                ? 'bg-[#EA580C] text-white shadow-xs'
                : 'text-[#5A6569] dark:text-[#A3B1B5] hover:text-[#182124] dark:hover:text-[#F4F1EC]'
            }`}
          >
            Emergency Rescue
          </button>
        </div>

        {subTab === 'feed' && (
          <button
            onClick={() => setShowPostForm((v) => !v)}
            className="min-h-[40px] px-4 rounded-xl bg-[#0F766E] hover:bg-[#0D625C] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Share Story
          </button>
        )}
      </div>

      {subTab === 'feed' && (
        <div className="space-y-5">
          {showPostForm && (
            <form
              onSubmit={handlePostSubmit}
              className="rounded-2xl bg-white dark:bg-[#182124] border border-[#E5DFD5] dark:border-[#2A373B] p-5 space-y-4"
            >
              <h3 className="text-base font-semibold">Share a Rescue Story or Pet Care Tip</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <select
                  value={postCategory}
                  onChange={(e) => setPostCategory(e.target.value as CommunityPost['category'])}
                  className="h-11 px-3 rounded-xl bg-[#FAF7F2] dark:bg-[#111618] border border-[#E5DFD5] dark:border-[#2A373B] text-sm"
                >
                  <option value="Rescue Story">Rescue Story</option>
                  <option value="Adoption Story">Adoption Story</option>
                  <option value="Pet Care">Pet Care</option>
                  <option value="Welfare Update">Welfare Update</option>
                </select>
                <input
                  required
                  value={postTitle}
                  onChange={(e) => setPostTitle(e.target.value)}
                  placeholder="Headline"
                  className="md:col-span-2 h-11 px-3 rounded-xl bg-[#FAF7F2] dark:bg-[#111618] border border-[#E5DFD5] dark:border-[#2A373B] text-sm"
                />
              </div>
              <textarea
                required
                rows={3}
                value={postBody}
                onChange={(e) => setPostBody(e.target.value)}
                placeholder="Share helpful details, reunion tips, or animal welfare updates..."
                className="w-full p-3 rounded-xl bg-[#FAF7F2] dark:bg-[#111618] border border-[#E5DFD5] dark:border-[#2A373B] text-sm"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowPostForm(false)}
                  className="min-h-[40px] px-4 rounded-xl text-sm text-[#5A6569] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-5 rounded-xl bg-[#0F766E] text-white text-sm font-semibold cursor-pointer"
                >
                  Publish
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {posts.map((post) => (
              <article
                key={post.id}
                className="rounded-2xl bg-white dark:bg-[#182124] border border-[#E5DFD5] dark:border-[#2A373B] p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="text-xs text-[#5A6569] dark:text-[#A3B1B5]">
                    <span className="text-[#0F766E] dark:text-[#2DD4BF] font-medium">
                      {post.category}
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span>{post.authorName}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="tabular-nums">{post.createdAt}</span>
                  </div>
                  <h3 className="text-lg font-semibold text-[#182124] dark:text-[#F4F1EC] leading-snug">
                    {post.title}
                  </h3>
                  <p className="text-sm text-[#4A5559] dark:text-[#C1CDD1] leading-relaxed">
                    {post.body}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[#EFEAE1] dark:border-[#243034]">
                  <button
                    onClick={() => onLikePost(post.id)}
                    className="min-h-[36px] px-3 rounded-lg text-xs font-medium text-[#5A6569] dark:text-[#A3B1B5] hover:text-[#EA580C] hover:bg-[#FAF7F2] dark:hover:bg-[#222D31] inline-flex items-center gap-1.5 tabular-nums cursor-pointer"
                  >
                    <Heart className="w-4 h-4" />
                    {post.likes} Helpful
                  </button>
                  <button
                    onClick={() => onFlagContent('CommunityPost', post.id, 'User flagged for review')}
                    className="min-h-[36px] px-3 rounded-lg text-xs text-[#5A6569] dark:text-[#A3B1B5] hover:text-[#EA580C] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    Report
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {subTab === 'volunteers' && (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <form
            onSubmit={handleVolSubmit}
            className="lg:col-span-2 rounded-2xl bg-white dark:bg-[#182124] border border-[#E5DFD5] dark:border-[#2A373B] p-6 space-y-4 h-fit"
          >
            <div className="space-y-1">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <Users className="w-5 h-5 text-[#0F766E] dark:text-[#2DD4BF]" />
                Register as a Volunteer
              </h3>
              <p className="text-xs text-[#5A6569] dark:text-[#A3B1B5]">
                Receive nearby missing pet and injured animal alerts in your preferred zone.
              </p>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5A6569] dark:text-[#A3B1B5] mb-1">
                Full Name
              </label>
              <input
                required
                value={volName}
                onChange={(e) => setVolName(e.target.value)}
                placeholder="e.g., Arjun Nair"
                className="w-full h-11 px-3 rounded-xl bg-[#FAF7F2] dark:bg-[#111618] border border-[#E5DFD5] dark:border-[#2A373B] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5A6569] dark:text-[#A3B1B5] mb-1">
                Preferred Rescue Area
              </label>
              <input
                required
                value={volArea}
                onChange={(e) => setVolArea(e.target.value)}
                placeholder="e.g., Greenwood & Eastside"
                className="w-full h-11 px-3 rounded-xl bg-[#FAF7F2] dark:bg-[#111618] border border-[#E5DFD5] dark:border-[#2A373B] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5A6569] dark:text-[#A3B1B5] mb-1">
                Alert Radius: <span className="tabular-nums font-semibold">{volRadius} km</span>
              </label>
              <input
                type="range"
                min={2}
                max={15}
                value={volRadius}
                onChange={(e) => setVolRadius(Number(e.target.value))}
                className="w-full accent-[#0F766E]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5A6569] dark:text-[#A3B1B5] mb-1">
                Availability
              </label>
              <select
                value={volAvail}
                onChange={(e) => setVolAvail(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#FAF7F2] dark:bg-[#111618] border border-[#E5DFD5] dark:border-[#2A373B] text-sm"
              >
                <option value="Evenings & Weekends">Evenings &amp; Weekends</option>
                <option value="Mornings">Mornings</option>
                <option value="On-call rescue transport">On-call rescue transport</option>
                <option value="Temporary foster home">Temporary foster home</option>
              </select>
            </div>
            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-[#0F766E] hover:bg-[#0D625C] text-white text-sm font-semibold cursor-pointer"
            >
              Join Rescue Network
            </button>
          </form>

          <div className="lg:col-span-3 space-y-4">
            <h3 className="text-lg font-semibold">Active Local Volunteers</h3>
            <div className="rounded-2xl bg-white dark:bg-[#182124] border border-[#E5DFD5] dark:border-[#2A373B] divide-y divide-[#EFEAE1] dark:divide-[#243034]">
              {volunteers.map((v) => (
                <div key={v.id} className="p-5 flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-sm font-semibold text-[#182124] dark:text-[#F4F1EC] flex items-center gap-1.5">
                      {v.name}
                      {v.verified && (
                        <ShieldCheck className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF]" />
                      )}
                    </div>
                    <div className="text-xs text-[#5A6569] dark:text-[#A3B1B5]">
                      {v.area} · {v.availability}
                    </div>
                  </div>
                  <div className="text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF] tabular-nums whitespace-nowrap">
                    {v.radiusKm} km radius
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {subTab === 'emergency' && (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <form
            onSubmit={handleRescueSubmit}
            className="lg:col-span-2 rounded-2xl bg-white dark:bg-[#182124] border border-[#E5DFD5] dark:border-[#2A373B] p-6 space-y-4 h-fit"
          >
            <div className="space-y-1">
              <h3 className="text-lg font-semibold text-[#EA580C] flex items-center gap-2">
                <PhoneCall className="w-5 h-5" />
                Request Emergency Assistance
              </h3>
              <p className="text-xs text-[#5A6569] dark:text-[#A3B1B5]">
                Alert nearby verified rescue teams and clinics about an injured or abandoned animal.
              </p>
            </div>
            <input
              required
              value={rqTitle}
              onChange={(e) => setRqTitle(e.target.value)}
              placeholder="Short summary (e.g., Injured dog near park)"
              className="w-full h-11 px-3 rounded-xl bg-[#FAF7F2] dark:bg-[#111618] border border-[#E5DFD5] dark:border-[#2A373B] text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={rqUrgency}
                onChange={(e) => setRqUrgency(e.target.value as RescueRequest['urgency'])}
                className="h-11 px-3 rounded-xl bg-[#FAF7F2] dark:bg-[#111618] border border-[#E5DFD5] dark:border-[#2A373B] text-sm"
              >
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Standard">Standard</option>
              </select>
              <input
                required
                value={rqArea}
                onChange={(e) => setRqArea(e.target.value)}
                placeholder="Area / landmark"
                className="h-11 px-3 rounded-xl bg-[#FAF7F2] dark:bg-[#111618] border border-[#E5DFD5] dark:border-[#2A373B] text-sm"
              />
            </div>
            <textarea
              rows={3}
              value={rqDesc}
              onChange={(e) => setRqDesc(e.target.value)}
              placeholder="Condition, visibility, and whether the animal is safe right now..."
              className="w-full p-3 rounded-xl bg-[#FAF7F2] dark:bg-[#111618] border border-[#E5DFD5] dark:border-[#2A373B] text-sm"
            />
            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold cursor-pointer"
            >
              Dispatch Rescue Request
            </button>
          </form>

          <div className="lg:col-span-3 space-y-6">
            <div className="space-y-3">
              <h3 className="text-lg font-semibold">Open Rescue Requests</h3>
              <div className="rounded-2xl bg-white dark:bg-[#182124] border border-[#E5DFD5] dark:border-[#2A373B] divide-y divide-[#EFEAE1] dark:divide-[#243034]">
                {rescueRequests.map((rq) => (
                  <div key={rq.id} className="p-5 space-y-1.5">
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <span className={rq.urgency === 'Critical' ? 'text-[#EA580C] font-semibold' : 'text-[#0F766E] dark:text-[#2DD4BF] font-medium'}>
                        {rq.urgency} · {rq.status}
                      </span>
                      <span className="text-[#5A6569] dark:text-[#A3B1B5]">{rq.reportedAt}</span>
                    </div>
                    <div className="text-base font-semibold text-[#182124] dark:text-[#F4F1EC]">
                      {rq.title}
                    </div>
                    <div className="text-xs text-[#5A6569] dark:text-[#A3B1B5]">
                      {rq.area} — {rq.description}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-base font-semibold">Verified Emergency Clinics &amp; Shelters</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {shelters.slice(0, 2).map((sh) => (
                  <div
                    key={sh.id}
                    className="rounded-2xl bg-white dark:bg-[#182124] border border-[#E5DFD5] dark:border-[#2A373B] p-4 space-y-1"
                  >
                    <div className="text-xs text-[#0F766E] dark:text-[#2DD4BF] font-medium">
                      {sh.type} · {sh.distanceKm} km
                    </div>
                    <div className="text-sm font-semibold">{sh.name}</div>
                    <div className="text-xs text-[#5A6569] dark:text-[#A3B1B5]">{sh.hours}</div>
                    <div className="text-xs text-[#5A6569] dark:text-[#A3B1B5]">{sh.address}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
