# ติดตั้ง Cinema บน 3 VM (Load balancer, Web app, Database)

```
ผู้ใช้ ──80──> VM 1 Load balancer ──3001, 3002──> VM 2 Web app ──8000──> VM 3 Database
               (nginx)                            (Next.js 2 container)   (Supabase แบบ self-host)
```

เบราว์เซอร์คุยกับ VM 1 เท่านั้น เว็บเรียกฐานข้อมูลจากฝั่งเซิร์ฟเวอร์ทั้งหมด VM 2 และ VM 3 จึงไม่ต้องเปิดพอร์ตบริการสู่อินเทอร์เน็ต

| VM | โฟลเดอร์ | สิ่งที่รัน | ขนาดแนะนำ (ประมาณการ) |
|---|---|---|---|
| 1 Load balancer | `deploy/lb` | nginx | RAM 1 GB, ดิสก์ 10 GB |
| 2 Web app | `deploy/web` | เว็บ 2 container จาก image เดียวกัน | RAM 2 GB, ดิสก์ 20 GB |
| 3 Database | `deploy/db` | Postgres, Auth, REST, API gateway ของ Supabase | RAM 2 GB ขึ้นไป, ดิสก์ 20 GB |

ติดตั้งตามลำดับ **VM 3 → VM 2 → VM 1** เพราะเว็บต้องใช้ที่อยู่และคีย์ของฐานข้อมูลตอน build

## 0. เตรียมเครื่อง

ใช้ Ubuntu ทั้ง 3 เครื่อง อยู่ในเครือข่าย (VPC) เดียวกัน จด private IP ของทุกเครื่อง และ public IP ของ VM 1 ไว้ ตัวอย่างในคู่มือนี้ใช้:

- VM 1: private `10.0.0.10`, public `203.0.113.10`
- VM 2: private `10.0.0.20`
- VM 3: private `10.0.0.30`

**Firewall / Security Group (ขาเข้า)**

| VM | พอร์ต | เปิดให้ |
|---|---|---|
| 1 | 80 | ทุกคน (`0.0.0.0/0`) |
| 2 | 3001-3002 | เฉพาะ VM 1 (private IP หรือ Security Group ของ VM 1) |
| 3 | 8000 | เฉพาะ VM 2 (private IP หรือ Security Group ของ VM 2) |
| ทุกเครื่อง | 22 | เฉพาะ IP ของคุณ |

ต้องตั้งที่ Security Group หรือ firewall นอกเครื่อง เพราะพอร์ตที่ Docker เปิดจะข้ามกฎของ `ufw` ทั้ง 3 เครื่องต้องออกอินเทอร์เน็ตได้เพื่อดาวน์โหลด image และ VM 2 ต้องเรียก TMDB

**ลง Docker และโค้ด (ทำทั้ง 3 เครื่อง)**

```bash
sudo apt-get update && sudo apt-get install -y git openssl curl
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER
newgrp docker
git clone -b master https://github.com/Byte-WM/BookingSeat.git ~/BookingSeat
```

**เพิ่ม swap ถ้า VM 2 หรือ VM 3 มี RAM 2 GB หรือน้อยกว่า**

```bash
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile
sudo mkswap /swapfile && sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

## 1. VM 3: Database

```bash
cd ~/BookingSeat/deploy/db
bash install.sh 10.0.0.30 http://203.0.113.10
bash migrate.sh --demo
```

- `install.sh` รับ private IP ของ VM 3 กับที่อยู่เว็บ (public IP ของ VM 1) จากนั้นดาวน์โหลด Supabase v0.8.6 ไปที่ `~/supabase` สุ่มรหัสผ่านและคีย์ใหม่ แล้วเริ่มระบบ ตอนจบจะพิมพ์ 2 บรรทัดที่ต้องใช้ใน VM 2
- `migrate.sh` สร้างตาราง ฟังก์ชัน โรง และที่นั่ง ตัวเลือก `--demo` เพิ่มหนังกับรอบฉาย 7 วัน

รหัสทั้งหมดอยู่ใน `~/supabase/.env` ห้าม commit หรือส่งให้ใคร

## 2. VM 2: Web app

```bash
cd ~/BookingSeat/deploy/web
cp .env.example .env
nano .env
```

ใส่ 2 บรรทัดที่ได้จาก VM 3, `NEXT_PUBLIC_SITE_URL=http://203.0.113.10` และ `TMDB_API_KEY` แล้วตรวจว่าต่อถึงฐานข้อมูล:

```bash
set -a; . ./.env; set +a
curl -i -H "apikey: $NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY" "$NEXT_PUBLIC_SUPABASE_URL/rest/v1/halls?select=name"
```

ควรได้ `200` พร้อมชื่อ Hall 1 ถึง Hall 3 จากนั้น build และเริ่มเว็บ:

```bash
docker compose build
docker compose up -d
docker compose ps
```

`web1` และ `web2` ควรขึ้น `healthy` ภายในประมาณ 1 นาที

## 3. VM 1: Load balancer

```bash
cd ~/BookingSeat/deploy/lb
echo "WEB_HOST=10.0.0.20" > .env
docker compose up -d
```

เปิด `http://203.0.113.10` จากเครื่องของคุณ

## 4. ตั้ง Admin และตรวจระบบ

1. สมัครสมาชิกบนเว็บ แล้วตั้งเป็น Admin ที่ VM 3:

   ```bash
   cd ~/BookingSeat/deploy/db
   bash make-admin.sh you@your-email
   ```

2. ถ้าต้องการการจองตัวอย่าง ให้สมัครบัญชีลูกค้าเพิ่ม 1 ถึง 3 บัญชี แล้วรัน `bash migrate.sh --demo` อีกครั้ง
3. **ดูการกระจายโหลด** ที่ VM 1 แล้วรีเฟรชเว็บหลายครั้ง ค่า `to=` ควรสลับระหว่าง `:3001` กับ `:3002`:

   ```bash
   docker compose logs -f lb
   ```

4. **ทดสอบ container ล่ม** ที่ VM 2: `docker compose stop web1` เว็บควรยังเปิดได้ แล้วเปิดกลับด้วย `docker compose start web1`
5. **ตรวจว่าปิดพอร์ตแล้ว** จากเครื่องของคุณ: `http://<public IP ของ VM 2>:3001` และ `http://<public IP ของ VM 3>:8000` ต้องเปิดไม่ได้

## งานประจำ

ทุก container ตั้ง `restart: unless-stopped` จึงกลับมาเองหลังเปิดเครื่องใหม่

| งาน | เครื่อง | คำสั่ง |
|---|---|---|
| อัปเดตเว็บ | VM 2 | `git pull`, `docker compose build`, `docker compose up -d` ใน `deploy/web` |
| เพิ่ม migration ใหม่ | VM 3 | `git pull`, `bash migrate.sh` ใน `deploy/db` |
| ดู log | VM 1, 2 | `docker compose logs -f` ในโฟลเดอร์ของเครื่องนั้น |
| ดู log ฐานข้อมูล | VM 3 | `cd ~/supabase && docker compose logs -f db auth rest api-gw` |
| สำรองข้อมูล | VM 3 | `cd ~/supabase && docker compose exec -T db pg_dump -U postgres -Fc postgres > ~/cinema-$(date +%F).dump` |

**เปิดหน้า Supabase Studio (ไม่บังคับ):** ใช้ RAM เพิ่ม จึงไม่ได้เปิดไว้

1. ที่ VM 3: `cd ~/supabase && docker compose up -d meta studio`
2. ที่เครื่องของคุณ: `ssh -L 8000:localhost:8000 ubuntu@<public IP ของ VM 3>`
3. เปิด `http://localhost:8000` ชื่อผู้ใช้และรหัสคือ `DASHBOARD_USERNAME` กับ `DASHBOARD_PASSWORD` ใน `~/supabase/.env`

## ข้อควรรู้

- **เริ่มด้วยฐานข้อมูลใหม่:** บัญชีและการจองบน Supabase Cloud ไม่ได้ย้ายมาด้วย
- **public IP ของ VM 1 เปลี่ยน** (เช่น stop แล้ว start บน AWS โดยไม่มี Elastic IP): แก้ `NEXT_PUBLIC_SITE_URL` ที่ VM 2 แล้ว build ใหม่ และรัน `install.sh` ซ้ำที่ VM 3 ด้วยที่อยู่ใหม่ ข้อมูลและรหัสเดิมยังอยู่
- **ถ้า VM ใดล่ม เว็บจะหยุด:** load balancer ช่วยได้เมื่อ container เว็บตัวใดตัวหนึ่งล่ม แต่แต่ละชั้นยังมี VM เดียว
- **ยังเป็น HTTP:** รหัสผ่านที่ส่งไม่ถูกเข้ารหัส ก่อนใช้จริงต้องมีโดเมนและใบรับรอง TLS ที่ VM 1

## แก้ปัญหา

| อาการ | ตรวจ |
|---|---|
| เว็บขึ้น `502 Bad Gateway` | ที่ VM 2 รัน `docker compose ps`; ตรวจ `WEB_HOST` และพอร์ต 3001-3002 ที่เปิดให้ VM 1 |
| เว็บเปิดได้แต่ไม่มีรอบฉาย หรือสมัครไม่ได้ | รันคำสั่ง `curl` ในขั้นที่ 2; ตรวจพอร์ต 8000 ที่เปิดให้ VM 2 |
| แก้ `.env` ของเว็บแล้วไม่เปลี่ยน | ค่า `NEXT_PUBLIC_` ฝังใน image ต้อง `docker compose build` ใหม่ |
| `install.sh` รอจนหมดเวลา | `cd ~/supabase && docker compose ps` และดู log; มักเกิดจาก RAM หรือดิสก์ไม่พอ |
