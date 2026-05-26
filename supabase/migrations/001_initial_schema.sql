-- ============================================================
-- 개신클럽 초기 스키마
-- ============================================================

-- ENUM 타입 정의
CREATE TYPE club_role AS ENUM ('president', 'executive', 'treasurer', 'member', 'on_leave', 'graduate');
CREATE TYPE join_request_status AS ENUM ('pending', 'approved', 'rejected');
CREATE TYPE post_type AS ENUM ('notice', 'post');
CREATE TYPE fee_type AS ENUM ('income', 'expense');
CREATE TYPE payment_status AS ENUM ('pending', 'paid');
CREATE TYPE room_type AS ENUM ('club', 'subgroup');
CREATE TYPE club_category AS ENUM ('학술', '체육', '문화/예술', '봉사', '기타');

-- ============================================================
-- users (auth.users 확장)
-- ============================================================
CREATE TABLE public.users (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email       TEXT NOT NULL UNIQUE,
  name        TEXT NOT NULL,
  department  TEXT NOT NULL,
  student_id  TEXT NOT NULL,
  phone       TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- clubs
-- ============================================================
CREATE TABLE public.clubs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT NOT NULL,
  category        club_category NOT NULL,
  description     TEXT NOT NULL,
  cover_image_url TEXT,
  owner_id        UUID NOT NULL REFERENCES public.users(id),
  join_condition  TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- club_members
-- ============================================================
CREATE TABLE public.club_members (
  id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id   UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  user_id   UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  role      club_role NOT NULL DEFAULT 'member',
  position  TEXT,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (club_id, user_id)
);

-- ============================================================
-- join_requests
-- ============================================================
CREATE TABLE public.join_requests (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id       UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  user_id       UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  intro         TEXT NOT NULL DEFAULT '',
  status        join_request_status NOT NULL DEFAULT 'pending',
  reject_reason TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- subgroups
-- ============================================================
CREATE TABLE public.subgroups (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id     UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  owner_id    UUID NOT NULL REFERENCES public.users(id),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.subgroup_members (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subgroup_id  UUID NOT NULL REFERENCES public.subgroups(id) ON DELETE CASCADE,
  user_id      UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  joined_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (subgroup_id, user_id)
);

-- ============================================================
-- posts
-- ============================================================
CREATE TABLE public.posts (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id      UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  subgroup_id  UUID REFERENCES public.subgroups(id) ON DELETE CASCADE,
  author_id    UUID NOT NULL REFERENCES public.users(id),
  type         post_type NOT NULL DEFAULT 'post',
  title        TEXT NOT NULL DEFAULT '',
  content      TEXT NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.post_attachments (
  id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id   UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_url  TEXT NOT NULL,
  file_type TEXT NOT NULL DEFAULT 'image'
);

CREATE TABLE public.comments (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id    UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  author_id  UUID NOT NULL REFERENCES public.users(id),
  content    TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.post_likes (
  post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  PRIMARY KEY (post_id, user_id)
);

-- ============================================================
-- events (행사 수요조사)
-- ============================================================
CREATE TABLE public.events (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id     UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  author_id   UUID NOT NULL REFERENCES public.users(id),
  title       TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  deadline    TIMESTAMPTZ NOT NULL,
  is_closed   BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.event_options (
  id       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  label    TEXT NOT NULL
);

CREATE TABLE public.event_responses (
  event_id  UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  user_id   UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  option_id UUID NOT NULL REFERENCES public.event_options(id) ON DELETE CASCADE,
  PRIMARY KEY (event_id, user_id, option_id)
);

-- ============================================================
-- fees (회비)
-- ============================================================
CREATE TABLE public.fees (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id     UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  type        fee_type NOT NULL,
  amount      INTEGER NOT NULL,
  description TEXT NOT NULL,
  receipt_url TEXT,
  recorded_by UUID NOT NULL REFERENCES public.users(id),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.fee_payments (
  id       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id  UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  user_id  UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  amount   INTEGER NOT NULL,
  due_date DATE NOT NULL,
  paid_at  TIMESTAMPTZ,
  status   payment_status NOT NULL DEFAULT 'pending'
);

-- ============================================================
-- archives
-- ============================================================
CREATE TABLE public.archives (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id     UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  folder      TEXT NOT NULL DEFAULT '기본',
  file_name   TEXT NOT NULL,
  file_url    TEXT NOT NULL,
  file_size   INTEGER NOT NULL DEFAULT 0,
  uploaded_by UUID NOT NULL REFERENCES public.users(id),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- messages (채팅)
-- ============================================================
CREATE TABLE public.messages (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id    UUID NOT NULL,
  room_type  room_type NOT NULL,
  sender_id  UUID NOT NULL REFERENCES public.users(id),
  content    TEXT NOT NULL,
  image_url  TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- notifications
-- ============================================================
CREATE TABLE public.notifications (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  type       TEXT NOT NULL,
  payload    JSONB NOT NULL DEFAULT '{}',
  is_read    BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 인덱스
-- ============================================================
CREATE INDEX idx_club_members_club ON public.club_members(club_id);
CREATE INDEX idx_club_members_user ON public.club_members(user_id);
CREATE INDEX idx_posts_club ON public.posts(club_id, created_at DESC);
CREATE INDEX idx_posts_subgroup ON public.posts(subgroup_id, created_at DESC);
CREATE INDEX idx_join_requests_club ON public.join_requests(club_id, status);
CREATE INDEX idx_messages_room ON public.messages(room_id, created_at DESC);
CREATE INDEX idx_notifications_user ON public.notifications(user_id, is_read, created_at DESC);
CREATE INDEX idx_fees_club ON public.fees(club_id, created_at DESC);
CREATE INDEX idx_fee_payments_club ON public.fee_payments(club_id, status);
CREATE INDEX idx_archives_club ON public.archives(club_id, folder);

-- Full-text search index for clubs
CREATE INDEX idx_clubs_fts ON public.clubs USING GIN (to_tsvector('simple', name || ' ' || description));

-- ============================================================
-- RLS (Row Level Security)
-- ============================================================
ALTER TABLE public.users           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clubs           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_members    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.join_requests   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subgroups       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subgroup_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_likes      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_options   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fees            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fee_payments    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.archives        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications   ENABLE ROW LEVEL SECURITY;

-- 헬퍼 함수: 현재 사용자의 동아리 내 역할 반환
CREATE OR REPLACE FUNCTION public.my_club_role(p_club_id UUID)
RETURNS club_role LANGUAGE sql STABLE AS $$
  SELECT role FROM public.club_members
  WHERE club_id = p_club_id AND user_id = auth.uid()
  LIMIT 1;
$$;

-- 헬퍼 함수: 현재 사용자가 동아리 임원 이상인지 확인
CREATE OR REPLACE FUNCTION public.is_club_staff(p_club_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.club_members
    WHERE club_id = p_club_id
      AND user_id = auth.uid()
      AND role IN ('president', 'executive', 'treasurer')
  );
$$;

-- users: 본인만 수정, 인증된 사용자는 조회 가능
CREATE POLICY "users_select" ON public.users FOR SELECT TO authenticated USING (true);
CREATE POLICY "users_insert" ON public.users FOR INSERT TO authenticated WITH CHECK (id = auth.uid());
CREATE POLICY "users_update" ON public.users FOR UPDATE TO authenticated USING (id = auth.uid());

-- clubs: 인증된 사용자는 조회, 가입된 사용자만 상세 조회
CREATE POLICY "clubs_select" ON public.clubs FOR SELECT TO authenticated USING (true);
CREATE POLICY "clubs_insert" ON public.clubs FOR INSERT TO authenticated WITH CHECK (owner_id = auth.uid());
CREATE POLICY "clubs_update" ON public.clubs FOR UPDATE TO authenticated
  USING (public.is_club_staff(id));

-- club_members: 해당 동아리 멤버만 조회
CREATE POLICY "members_select" ON public.club_members FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.club_members cm WHERE cm.club_id = club_id AND cm.user_id = auth.uid()));
CREATE POLICY "members_insert" ON public.club_members FOR INSERT TO authenticated
  WITH CHECK (public.is_club_staff(club_id));
CREATE POLICY "members_update" ON public.club_members FOR UPDATE TO authenticated
  USING (public.is_club_staff(club_id));
CREATE POLICY "members_delete" ON public.club_members FOR DELETE TO authenticated
  USING (public.my_club_role(club_id) = 'president' OR user_id = auth.uid());

-- join_requests
CREATE POLICY "join_requests_select" ON public.join_requests FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_club_staff(club_id));
CREATE POLICY "join_requests_insert" ON public.join_requests FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());
CREATE POLICY "join_requests_update" ON public.join_requests FOR UPDATE TO authenticated
  USING (public.is_club_staff(club_id));

-- posts: 동아리 멤버만 조회/작성
CREATE POLICY "posts_select" ON public.posts FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.club_members cm WHERE cm.club_id = posts.club_id AND cm.user_id = auth.uid()));
CREATE POLICY "posts_insert" ON public.posts FOR INSERT TO authenticated
  WITH CHECK (author_id = auth.uid() AND EXISTS (SELECT 1 FROM public.club_members cm WHERE cm.club_id = club_id AND cm.user_id = auth.uid()));
CREATE POLICY "posts_update" ON public.posts FOR UPDATE TO authenticated
  USING (author_id = auth.uid() OR public.is_club_staff(club_id));
CREATE POLICY "posts_delete" ON public.posts FOR DELETE TO authenticated
  USING (author_id = auth.uid() OR public.is_club_staff(club_id));

-- post_attachments
CREATE POLICY "attachments_select" ON public.post_attachments FOR SELECT TO authenticated USING (true);
CREATE POLICY "attachments_insert" ON public.post_attachments FOR INSERT TO authenticated WITH CHECK (true);

-- comments
CREATE POLICY "comments_select" ON public.comments FOR SELECT TO authenticated USING (true);
CREATE POLICY "comments_insert" ON public.comments FOR INSERT TO authenticated
  WITH CHECK (author_id = auth.uid());
CREATE POLICY "comments_delete" ON public.comments FOR DELETE TO authenticated
  USING (author_id = auth.uid());

-- post_likes
CREATE POLICY "likes_select" ON public.post_likes FOR SELECT TO authenticated USING (true);
CREATE POLICY "likes_insert" ON public.post_likes FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "likes_delete" ON public.post_likes FOR DELETE TO authenticated USING (user_id = auth.uid());

-- events
CREATE POLICY "events_select" ON public.events FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.club_members cm WHERE cm.club_id = events.club_id AND cm.user_id = auth.uid()));
CREATE POLICY "events_insert" ON public.events FOR INSERT TO authenticated
  WITH CHECK (public.is_club_staff(club_id));
CREATE POLICY "events_update" ON public.events FOR UPDATE TO authenticated
  USING (public.is_club_staff(club_id));

-- event_options & responses
CREATE POLICY "event_options_select" ON public.event_options FOR SELECT TO authenticated USING (true);
CREATE POLICY "event_options_insert" ON public.event_options FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "event_responses_all" ON public.event_responses FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- fees
CREATE POLICY "fees_select" ON public.fees FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.club_members cm WHERE cm.club_id = fees.club_id AND cm.user_id = auth.uid()));
CREATE POLICY "fees_insert" ON public.fees FOR INSERT TO authenticated
  WITH CHECK (recorded_by = auth.uid() AND public.is_club_staff(club_id));

-- fee_payments
CREATE POLICY "fee_payments_select" ON public.fee_payments FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_club_staff(club_id));
CREATE POLICY "fee_payments_insert" ON public.fee_payments FOR INSERT TO authenticated
  WITH CHECK (public.is_club_staff(club_id));
CREATE POLICY "fee_payments_update" ON public.fee_payments FOR UPDATE TO authenticated
  USING (public.is_club_staff(club_id));

-- archives
CREATE POLICY "archives_select" ON public.archives FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.club_members cm WHERE cm.club_id = archives.club_id AND cm.user_id = auth.uid()));
CREATE POLICY "archives_insert" ON public.archives FOR INSERT TO authenticated
  WITH CHECK (uploaded_by = auth.uid() AND public.my_club_role(club_id) IN ('president','executive','treasurer','member'));

-- messages
CREATE POLICY "messages_select" ON public.messages FOR SELECT TO authenticated USING (true);
CREATE POLICY "messages_insert" ON public.messages FOR INSERT TO authenticated
  WITH CHECK (sender_id = auth.uid());

-- notifications
CREATE POLICY "notifications_select" ON public.notifications FOR SELECT TO authenticated
  USING (user_id = auth.uid());
CREATE POLICY "notifications_update" ON public.notifications FOR UPDATE TO authenticated
  USING (user_id = auth.uid());
CREATE POLICY "notifications_insert" ON public.notifications FOR INSERT TO authenticated WITH CHECK (true);

-- subgroups
CREATE POLICY "subgroups_select" ON public.subgroups FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.club_members cm WHERE cm.club_id = subgroups.club_id AND cm.user_id = auth.uid()));
CREATE POLICY "subgroups_insert" ON public.subgroups FOR INSERT TO authenticated
  WITH CHECK (public.is_club_staff(club_id));

-- subgroup_members
CREATE POLICY "subgroup_members_select" ON public.subgroup_members FOR SELECT TO authenticated USING (true);
CREATE POLICY "subgroup_members_insert" ON public.subgroup_members FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "subgroup_members_delete" ON public.subgroup_members FOR DELETE TO authenticated USING (user_id = auth.uid());

-- ============================================================
-- Realtime 활성화 (채팅, 알림용)
-- ============================================================
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
