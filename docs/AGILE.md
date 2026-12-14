# Sprint plan

Each story is one GitHub issue. Stories marked **in starter code** already have code: open the issue, read and verify that code, then close it. The rest are yours to build. Keep the history honest: do not backdate issues or present starter stories as sprints you ran.

## Set up the board
1. Issues > Milestones: create the three milestones below.
2. Labels: `story`, `starter`, `todo`.
3. New issue per story; paste the sentence and acceptance criteria; set the milestone.
4. Projects > New project > Board, with columns Todo, In progress, Review, Done. Add the issues.
5. For each open story: branch `feat/<short-name>`, conventional commits, pull request with `Closes #<number>`.

## Milestone: Sprint 1: Foundation and auth

### 1. Set up monorepo, Docker and database  (in starter code)
As a developer, I want one command to start everything, so that the team runs the same setup.

- [ ] compose starts all services
- [ ] migrations apply automatically

### 2. Register  (in starter code)
As a visitor, I want to create an account, so that my links are private.

- [ ] password stored as bcrypt hash
- [ ] duplicate email gets 409

### 3. Log in  (in starter code)
As a user, I want to log in, so that I can reach my dashboard.

- [ ] JWT expires in 1 day
- [ ] same error for wrong email or password

### 4. Rate limit login  (to do)
As a owner, I want login attempts limited, so that passwords are harder to guess.

- [ ] 429 after repeated failures
- [ ] has tests

### 5. Add HTTPS  (to do)
As a user, I want an encrypted connection, so that my password is not sent in clear text.

- [ ] valid certificate
- [ ] HTTP redirects to HTTPS

## Milestone: Sprint 2: Links and redirect

### 6. Create a short link  (in starter code)
As a user, I want to shorten a URL, so that it is easy to share.

- [ ] base62 code
- [ ] optional alias and expiry

### 7. Redirect  (in starter code)
As a visitor, I want a short link to open the page, so that I get there quickly.

- [ ] 302
- [ ] 404 unknown, 410 expired

### 8. Cache lookups  (in starter code)
As a visitor, I want fast redirects, so that I do not wait.

- [ ] cache-aside with TTL
- [ ] cleared on update and delete

### 9. Limit link creation  (in starter code)
As a owner, I want creation limited per user, so that nobody floods the database.

- [ ] 429 with Retry-After

### 10. Edit a link in the dashboard  (to do)
As a user, I want to change URL or expiry, so that I can fix mistakes.

- [ ] uses PATCH
- [ ] shows validation errors

### 11. Paginate the link list  (to do)
As a user, I want to see more than 100 links, so that old links stay reachable.

- [ ] cursor or page parameter

## Milestone: Sprint 3: Analytics and delivery

### 12. Record clicks asynchronously  (in starter code)
As a user, I want clicks recorded, so that I can measure reach.

- [ ] event on a Redis Stream
- [ ] counted once

### 13. View analytics  (in starter code)
As a user, I want a chart and breakdowns, so that I understand my traffic.

- [ ] total, per day, referrers, browser, device

### 14. Automated tests and CI  (in starter code)
As a developer, I want checks on every push, so that mistakes are caught early.

- [ ] lint, test, build pass

### 15. Deploy to EC2  (to do)
As a owner, I want automatic deployment, so that releases are repeatable.

- [ ] workflow succeeds
- [ ] health check passes on the server

### 16. Faster analytics consumer  (to do)
As a owner, I want stats written in batches, so that events are not dropped under load.

- [ ] load test before and after
- [ ] no double counting

### 17. Clean up processed events  (to do)
As a owner, I want old IDs removed, so that the table does not grow forever.

- [ ] scheduled cleanup
- [ ] redelivery still safe
