# Trenutna namestitev: Oracle Cloud (Always Free) + Cloudflare

Aplikacija teče na brezplačnem strežniku Oracle Cloud in je dosegljiva na
<https://salon.studentko.si> (prej salon.dormy.si, ki zdaj preusmerja sem). Postavljena je bila 30. 9. 2026 s skripto
`deploy/setup.sh`, torej točno tako, kot opisuje [SETUP.md](../SETUP.md).

| Kaj | Vrednost |
| --- | --- |
| Ponudnik | Oracle Cloud Infrastructure, račun Free Tier (nikoli ne kliknite *Upgrade*) |
| Regija | Germany Central (Frankfurt), `eu-frankfurt-1` |
| Instanca | `salon`, oblika `VM.Standard.E2.1.Micro` (Always Free), Ubuntu 24.04 |
| Javni IP | `193.122.61.104` — **rezerviran**, se ne spremeni (to je IP za Telemach) |
| Domena | `salon.studentko.si` (Cloudflare, zona `studentko.si`, A zapis na zgornji IP, Proxied; SSL način Full). `salon.dormy.si` je preusmeritev 301 (Redirect Rule v zoni dormy.si) |
| HTTPS | Let's Encrypt prek certbota, samodejno podaljševanje |
| Prijava | `ssh -i ~/.ssh/salon_oracle ubuntu@193.122.61.104` (ključ na razvojnem računalniku) |
| Koda | `/opt/salon/app` (git, veja `main`) |
| Baza | `/opt/salon/data/salon.db`, dnevna kopija ob 2:00 (`salon-backup`) |
| Nastavitve | `/etc/salon.env` (SMS je še na `log`) |
| Telemach | certifikat gre v `/opt/salon/secrets/`, potem po [GOLIVE.md](../GOLIVE.md) |

## Selitev na salon.studentko.si (decembra 2026)

Stran se seli s `salon.dormy.si` na **`salon.studentko.si`**. Koda nikjer ne
uporablja imena domene, zato se spremenita samo DNS in nginx.

**Stanje 26. 12. 2026: selitev je končana.** Vsi koraki so narejeni: zapis je
Proxied, salon.dormy.si preusmerja, strežnik ima novo kodo in potrdilo Let's
Encrypt za salon.studentko.si (staro za salon.dormy.si ostane, ni v rabi).
Samodejna obnova potrdila prek Cloudflare morda ne uspe; stran zaradi načina
Full kljub temu deluje naprej. Če želite potrdilo obnoviti ročno, zapis za nekaj
minut preklopite na DNS only, zaženite `sudo certbot renew` in ga vrnite na Proxied.

1. **Cloudflare, zona `studentko.si` → DNS:** zapis `A`, ime `salon`, vrednost
   `193.122.61.104`, najprej **DNS only** (siv oblaček), da certbot lahko
   preveri domeno.
2. **Na strežniku** (nova koda in nova domena v enem koraku; skripta je
   idempotentna in ničesar ne izbriše):
   ```bash
   ssh -i ~/.ssh/salon_oracle ubuntu@193.122.61.104
   sudo -u salon git -C /opt/salon/app pull
   sudo DOMAIN=salon.studentko.si bash /opt/salon/app/deploy/setup.sh
   ```
   Na vprašanje o potrdilu Let's Encrypt odgovorite `d`.
3. **Cloudflare:** zapis `salon` v `studentko.si` preklopite na **Proxied**
   (oranžen oblaček), kot je bil na dormy.
4. **Stara domena:** zona `dormy.si` → Rules → Redirect Rules → nova statična
   preusmeritev `salon.dormy.si/*` → `https://salon.studentko.si/${1}`, 301,
   ohrani poizvedbo. Shranjene povezave in zaznamki tako še delujejo.
5. Preverite `https://salon.studentko.si` in `/login`, nato v tej datoteki in v
   README zamenjajte `salon.dormy.si` z novo domeno.

## Požarni zid

Vrata 22, 80 in 443 so odprta na dveh mestih in obe morata ostati:

1. **Oracle → VCN → Default Security List** (ingress pravila 0.0.0.0/0 TCP 22, 80, 443);
2. **iptables na strežniku** (`/etc/iptables/rules.v4`, Oraclova slika privzeto
   zavrne vse razen 22). `deploy/setup.sh` doda 80 in 443 pred pravilo REJECT in
   shrani z `netfilter-persistent save`.

Na tem strežniku **ne nameščajte ufw**: odstrani paket iptables-persistent in z
njim Oraclova pravila, Oracle pa ufw na svojih slikah Ubuntu odsvetuje.

## Posodobitev kode

```bash
ssh -i ~/.ssh/salon_oracle ubuntu@193.122.61.104
sudo -u salon git -C /opt/salon/app pull
cd /opt/salon/app && sudo -u salon npm ci --omit=dev
sudo systemctl restart salon
```

Ali preprosto ponovno zaženite `deploy/setup.sh` — je idempotenten in ničesar ne
izbriše.

## Kaj Oracle lahko naredi z brezplačnim strežnikom

Always Free instanco, ki je 7 dni zapored skoraj brez prometa, lahko Oracle
ustavi (ne izbriše). Salon ima dnevni promet, tako da se to ne bi smelo zgoditi;
če se, jo v konzoli samo znova zaženete (*Start*). Baza in nastavitve ostanejo.
