# Sets $node, the Node.js that runs the audit script. bin/audit-tools reads this file; it is not run on its own.
#
# An audit session uses the one its launcher ran with. Anywhere else it is the one on the path, if that is new enough, or
# a copy that only the audit uses. On a computer that has neither, /audit asks whether to download that copy, and on a
# yes calls `audit-tools get-node`. That fetches the official build named in node.sums from nodejs.org, keeps it only if
# its SHA-256 is the one given there, and puts the one program in it, node, in the plugin's data folder. A plugin update
# leaves that folder alone, and uninstalling the plugin deletes it.

LEAST=22
release_of() { "$1" --version 2>/dev/null; }
new_enough() { v=$(release_of "$1"); v=${v#v}; [ "${v%%.*}" -ge $LEAST ] 2>/dev/null; }

# Claude Code keeps an installed plugin in cache/<marketplace>/<plugin>/<version> below its plugins folder, and gives it
# data/<plugin>-<marketplace> there. A copy of the plugin anywhere else has no data folder, so nothing is offered.
data=
find_data() {
  plugin=$(cd "$(dirname "$0")/../.." && pwd)
  market=$(dirname "$plugin")
  cache=$(dirname "$market")
  top=$(dirname "$cache")
  [ "$(basename "$cache")" = cache ] && [ -f "$top/installed_plugins.json" ] || return 1
  data=$top/data/$(printf %s "$(basename "$plugin")-$(basename "$market")" | LC_ALL=C tr -c 'A-Za-z0-9_-' '-')
}

node=${AUDIT_PLAYBOOK_NODE:-}
if [ -z "$node" ]; then
  if new_enough node; then node=node
  elif find_data && new_enough "$data/node/node"; then node=$data/node/node
  fi
fi

# The build for this computer: sets sum, file, mb and release, or fails when node.sums has none that runs here.
build() {
  [ -n "$data" ] || return 1
  case $(uname -s) in
    Linux) ls /lib/ld-musl-* >/dev/null 2>&1 && return 1; os=linux ;; # the builds need glibc
    Darwin) os=darwin ;;
    MINGW* | MSYS* | CYGWIN*) os=win ;;
    *) return 1 ;;
  esac
  case $(uname -m) in x86_64 | amd64) cpu=x64 ;; arm64 | aarch64) cpu=arm64 ;; *) return 1 ;; esac
  set -- $(grep -- "-$os-$cpu\." "$(dirname "$0")/../setup/node.sums")
  [ $# -eq 3 ] || return 1
  sum=$1 file=$2 mb=$3 release=${2#node-}
  release=${release%%-*}
}

# Everything happens in a folder of its own beside the final one, so a download that fails leaves nothing behind.
download() {
  build || { echo 'There is no Node.js build to download for this computer.'; return 1; }
  mkdir -p "$data" && part=$(mktemp -d "$data/node.XXXXXX") || return 1
  trap 'rm -rf "$part"' EXIT
  trap 'exit 1' HUP INT TERM
  (
    cd "$part" || exit 1
    url=https://nodejs.org/dist/$release/$file
    echo "Downloading $url ($mb MB)"
    if command -v curl >/dev/null; then curl -fsSL --proto '=https' --connect-timeout 30 --retry 2 -o "$file" "$url"
    elif command -v wget >/dev/null; then wget -q -O "$file" "$url"
    else echo 'Neither curl nor wget is on this computer.'; false
    fi || { echo 'The download failed.'; exit 1; }
    got=$( { sha256sum "$file" || shasum -a 256 "$file"; } 2>/dev/null)
    [ "${got%% *}" = "$sum" ] || { echo 'The file that came is not the one this plugin names (its SHA-256 differs), so it was deleted.'; exit 1; }
    mkdir node || exit 1
    case $file in
      *.zip) unzip -q -j "$file" "${file%.zip}/node.exe" -d node ;;
      *) tar -xzf "$file" -C node --strip-components=2 "${file%.tar.gz}/bin/node" ;;
    esac
    [ "$(release_of ./node/node)" = "$release" ] || { echo 'That build does not run on this computer.'; exit 1; }
  ) || return 1
  # Windows can hold a program that has just run for a moment longer.
  for wait in 0 1 2 4; do
    sleep $wait
    rm -rf "$data/node" && mv "$part/node" "$data/node" 2>/dev/null && break
  done
  new_enough "$data/node/node" || { echo "Node.js could not be put in $data/node."; return 1; }
  node=$data/node/node
  echo "Node.js $release is ready, for the audit alone."
}

if [ "$1" = get-node ]; then
  if [ -n "$node" ]; then echo "Node.js $(release_of "$node") is here already. Nothing was downloaded."
  else download || { echo 'To install Node.js yourself: https://nodejs.org'; exit 1; }
  fi
  "$node" "$(dirname "$0")/../tools/audit-tools.mjs" session | sed 1d # how to start an audit, without the verdict above it
  exit 0
fi

if [ -z "$node" ]; then
  had=$(release_of node)
  echo "NO NODE.JS: the audit needs Node.js $LEAST or later, and this computer has ${had:-none}."
  if build; then
    echo "It can be downloaded for the audit alone: the official build of Node.js $release from https://nodejs.org, $mb MB"
    echo '(up to 130 MB once unpacked), into'
    echo "  $(cygpath -w "$data/node" 2>/dev/null || echo "$data/node")"
    echo 'It is kept only if its checksum is the one this plugin names. It needs no administrator rights, nothing else on this'
    echo 'computer changes, and uninstalling the plugin deletes it. The command that does this: audit-tools get-node'
    echo 'To install Node.js for every program instead: https://nodejs.org'
    [ "$1" != session ] || exit 0 # so that /audit goes on and Claude can ask
  else
    echo 'Install it from https://nodejs.org, then start Claude Code in a new terminal window and type /audit again.'
  fi
  exit 1
fi
