/* TCC compact mobile search and quick-actions controls.
   Existing menu filter and action handlers remain the source of truth. */
(function(){
  "use strict";
  const init=()=>{
    const searchToggle=document.getElementById("menuSearchToggle");
    const searchPanel=document.getElementById("menuSearchPanel");
    const searchInput=document.getElementById("menuSearch");
    const searchClose=document.getElementById("menuSearchClose");
    const quickBar=document.getElementById("mobileQuickActions");
    const quickToggle=document.getElementById("mobileBarToggle");
    if(!searchToggle||!searchPanel||!searchInput||!searchClose||!quickBar||!quickToggle)return;

    const mobile=window.matchMedia("(max-width:849px)");
    let searchOpen=false;

    const setSearchOpen=(open,focus)=>{
      searchOpen=!!open&&mobile.matches;
      if(searchOpen){
        const tabs=document.getElementById("foodTabs");
        const rect=tabs?.getBoundingClientRect();
        const top=rect?Math.max(8,Math.min(rect.top,window.innerHeight-58)):160;
        searchPanel.style.setProperty("--tcc-search-top",top+"px");
      }
      searchToggle.hidden=searchOpen;
      searchPanel.hidden=!searchOpen;
      searchToggle.setAttribute("aria-expanded",String(searchOpen));
      searchToggle.setAttribute("aria-label",searchOpen?"Menu search open":"Open menu search");
      if(searchOpen&&focus){
        window.setTimeout(()=>searchInput.focus({preventScroll:true}),80);
      }
    };

    const clearSearch=()=>{
      if(!searchInput.value)return;
      searchInput.value="";
      searchInput.dispatchEvent(new Event("input",{bubbles:true}));
    };

    searchToggle.addEventListener("click",()=>setSearchOpen(true,true));
    searchClose.addEventListener("click",()=>{
      clearSearch();
      setSearchOpen(false,false);
    });
    searchInput.addEventListener("keydown",event=>{
      if(event.key==="Escape"){
        setSearchOpen(false,false);
        searchToggle.focus({preventScroll:true});
      }
    });

    // Category navigation collapses the search control and clears any stale query.
    document.addEventListener("click",event=>{
      if(event.target.closest(".menu-tab,.food-tab")&&searchOpen){
        clearSearch();
        setSearchOpen(false,false);
      }
    });

    // On desktop, preserve the original always-visible full search field.
    const syncSearchViewport=()=>{
      if(mobile.matches){
        setSearchOpen(false,false);
      }else{
        searchOpen=false;
        searchToggle.hidden=true;
        searchPanel.hidden=false;
        searchToggle.setAttribute("aria-expanded","false");
      }
    };
    syncSearchViewport();
    mobile.addEventListener?.("change",syncSearchViewport);

    const setQuickBarOpen=open=>{
      const expanded=!!open&&mobile.matches;
      quickBar.classList.toggle("is-expanded",expanded);
      document.body.classList.toggle("tcc-quick-actions-open",expanded);
      quickToggle.setAttribute("aria-expanded",String(expanded));
      quickToggle.setAttribute("aria-label",expanded?"Close quick actions":"Open quick actions");
      quickToggle.querySelector("span").textContent=expanded?"×":"☰";
    };

    quickToggle.addEventListener("click",()=>{
      setQuickBarOpen(!quickBar.classList.contains("is-expanded"));
    });
    quickBar.addEventListener("click",event=>{
      if(event.target.closest(".mobile-bar-toggle"))return;
      if(event.target.closest("a,.tcc-mobile-history"))setQuickBarOpen(false);
    });
    document.addEventListener("keydown",event=>{
      if(event.key==="Escape"&&quickBar.classList.contains("is-expanded")){
        setQuickBarOpen(false);
        quickToggle.focus({preventScroll:true});
      }
    });
    document.addEventListener("pointerdown",event=>{
      if(quickBar.classList.contains("is-expanded")&&!quickBar.contains(event.target)){
        setQuickBarOpen(false);
      }
    });
    mobile.addEventListener?.("change",()=>setQuickBarOpen(false));
  };

  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});
  else init();
})();