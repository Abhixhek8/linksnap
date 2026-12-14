# Deploy to AWS EC2 (Ubuntu)

This serves plain HTTP, so passwords and tokens travel unencrypted. Use a test password, and add HTTPS before real users. Check current AWS pricing and free tier rules first, and stop the instance when you do not need it.

## 1. Create the server
1. EC2 > Launch instance: Ubuntu Server LTS, `t3.small` (or `t3.micro` with swap, step 5), 20 GB disk.
2. Create a key pair and download `linksnap.pem`.
3. Security group (this is your main firewall), inbound:
   - TCP 22: **your IP** for manual deploys. GitHub Actions connects from changing addresses, so for automatic deploys 22 must be open to `0.0.0.0/0`. Ubuntu on EC2 allows key login only.
   - TCP 80: `0.0.0.0/0`
4. Optional: attach an Elastic IP so the address stays the same.

## 2. Connect
```bash
chmod 400 linksnap.pem            # SSH refuses a key others can read
ssh -i linksnap.pem ubuntu@YOUR_IP
```

## 3. Install Docker
```bash
sudo apt-get update && sudo apt-get install -y ca-certificates curl git
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo $VERSION_CODENAME) stable" | sudo tee /etc/apt/sources.list.d/docker.list
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin
sudo usermod -aG docker $USER     # run docker without sudo
exit                              # log in again for this to apply
```

## 4. Firewall inside Ubuntu
```bash
sudo ufw allow OpenSSH            # do this BEFORE enabling, or you lock yourself out
sudo ufw allow 80/tcp
sudo ufw enable
```
Note: ports published by Docker bypass ufw. That is why compose binds the database, Redis and API to `127.0.0.1`, and why the security group matters.

## 5. Swap (only for 1 GB instances)
```bash
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile
sudo mkswap /swapfile && sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

## 6. Environment variables and first run
```bash
git clone https://github.com/Abhixhek8/linksnap.git ~/linksnap && cd ~/linksnap
cp .env.example .env
openssl rand -hex 32     # use as JWT_SECRET
openssl rand -hex 24     # use as POSTGRES_PASSWORD
nano .env                # also set PUBLIC_URL=http://YOUR_IP and FRONTEND_PORT=80
chmod 600 .env
docker compose up --build -d
docker compose ps -a     # migrate: Exited (0), others: running
curl http://localhost/health
```
Open `http://YOUR_IP`. A private repo needs a deploy key or token to clone.

PostgreSQL reads the password only when its volume is first created. Changing it later in `.env` alone will break the connection.

## 7. Automatic deploys
On your computer:
```bash
ssh-keygen -t ed25519 -f deploy_key -N ""      # a separate key just for GitHub
ssh -i linksnap.pem ubuntu@YOUR_IP "cat >> ~/.ssh/authorized_keys" < deploy_key.pub
ssh-keyscan YOUR_IP                             # the server's identity
```
Compare that identity with the server's own key (`cat /etc/ssh/ssh_host_ed25519_key.pub` on the server).

In the repo: Settings > Secrets and variables > Actions.

| Type | Name | Value |
|---|---|---|
| Secret | `EC2_HOST` | your IP |
| Secret | `EC2_USER` | `ubuntu` |
| Secret | `EC2_SSH_KEY` | contents of `deploy_key` |
| Secret | `EC2_KNOWN_HOSTS` | output of `ssh-keyscan` |
| Variable | `DEPLOY_ENABLED` | `true` |

Push to `main`, or run the Deploy workflow by hand. Never commit either key.

## Useful commands
```bash
docker compose logs -f api analytics
docker compose restart api
docker compose exec postgres pg_dump -U linksnap linksnap > backup.sql
docker compose down        # keeps data; "down -v" deletes it
df -h; docker image prune  # disk space
```
