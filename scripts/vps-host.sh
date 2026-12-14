# Read only a literal IPv4 address. Never source an arbitrary config file.
ip="${CLOUDLOAD_VPS_IP:-}"
if [[ -z "$ip" && -f .local/vps-host.txt ]]; then ip=$(cat .local/vps-host.txt); fi
if ! [[ "$ip" =~ ^([0-9]{1,3}\.){3}[0-9]{1,3}$ ]]; then
  echo 'Set CLOUDLOAD_VPS_IP or put the server IPv4 address in .local/vps-host.txt'
  exit 2
fi
IFS=. read -r -a parts <<< "$ip"
for n in "${parts[@]}"; do
  [[ "$n" == 0 || "$n" != 0* ]] && ((10#$n <= 255)) || { echo 'Invalid IPv4 address'; exit 2; }
done
